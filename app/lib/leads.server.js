/**
 * Lead intake pipeline (runs at the edge, before anything reaches WordPress):
 *   size cap → rate limit → honeypot + signed timer → Turnstile → validation → signed forward to WordPress.
 * Bots that trip the silent checks get a fake success so they learn nothing.
 */
import { getSite } from './cms.server';
import { detectBot, validateLead } from './lead-validation';
import { clientIp, hash, rateLimit, sign, verifyMac, verifyTurnstile } from './security.server';

const MAX_BODY = 20_000;
const LIMITS = [
  { name: 'burst', limit: 5, windowSeconds: 600 },
  { name: 'day', limit: 20, windowSeconds: 86_400 },
];

const FORM_TOKEN_MAX_AGE = 24 * 60 * 60 * 1000;

/** Issue "<ms timestamp>.<hmac>" so the minimum fill-time check can't be forged by bots. */
export async function formToken(env, now = Date.now()) {
  const ts = String(now);
  if (!env.PA_SHARED_SECRET) return ts;
  return `${ts}.${(await sign(env.PA_SHARED_SECRET, 'form', ts)).slice(7)}`;
}

/** Returns the time the form was rendered, or null if the token is missing, forged or stale. */
export async function readFormStart(env, token, now = Date.now()) {
  const [ts, mac] = String(token || '').split('.');
  if (!/^\d{13}$/.test(ts || '')) return null;
  const started = Number(ts);
  if (started > now || now - started > FORM_TOKEN_MAX_AGE) return null;
  if (!env.PA_SHARED_SECRET) return started;
  return (await verifyMac(env.PA_SHARED_SECRET, `form.${ts}`, mac)) ? started : null;
}

const json = (status, body) => ({ status, body });

export async function submitLead({ request, env, fetchImpl = fetch, now = Date.now() }) {
  if (request.method !== 'POST') return json(405, { ok: false });

  const length = Number(request.headers.get('content-length') || 0);
  if (length > MAX_BODY) return json(413, { ok: false, formError: 'Your message is too long.' });

  const ip = clientIp(request);
  const ipKey = await hash(`${ip}:${env.PA_SHARED_SECRET || ''}`);
  for (const rule of LIMITS) {
    const { allowed } = await rateLimit(env.CONTENT, {
      key: `lead:${rule.name}:${ipKey}`,
      limit: rule.limit,
      windowSeconds: rule.windowSeconds,
      now,
    });
    if (!allowed) {
      // Rule name only: the IP is personal data and the key is a salted hash.
      console.warn(`[lead] rate limited (${rule.name})`);
      return json(429, {
        ok: false,
        formError: 'Too many messages from your network. Please try again later or email me directly.',
      });
    }
  }

  let form;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return json(413, { ok: false, formError: 'Your message is too long.' });
    form = new URLSearchParams(text);
  } catch {
    return json(400, { ok: false, formError: 'Something went wrong. Please try again.' });
  }

  const startedAt = await readFormStart(env, form.get('t'), now);
  const bot = detectBot({ honeypot: form.get('fax'), startedAt: startedAt ?? 0, now });
  if (bot === 'honeypot' || bot === 'too-fast') {
    // Silent "success" so automated submitters learn nothing.
    console.warn('[lead] blocked', bot);
    return json(200, { ok: true });
  }
  if (bot) {
    // Expired or missing timer is usually a real person with an old tab: ask them to resend.
    // The page's loader re-runs after this action, so the form gets a fresh token.
    return json(400, {
      ok: false,
      formError: 'This form expired while the page was open. Please press send again.',
    });
  }

  if (env.TURNSTILE_SECRET_KEY) {
    const turnstile = await verifyTurnstile({
      secret: env.TURNSTILE_SECRET_KEY,
      token: form.get('cf-turnstile-response'),
      ip,
      fetchImpl,
    });
    if (!turnstile.success) {
      console.warn('[lead] turnstile rejected:', turnstile.reason || 'unknown');
      return json(400, {
        ok: false,
        formError: 'Please complete the security check and try again.',
      });
    }
  } else {
    console.warn('[lead] TURNSTILE_SECRET_KEY not set: relying on honeypot, timer and rate limits only');
  }

  const site = await getSite(env);
  const { data: lead, errors, valid } = validateLead(
    {
      name: form.get('name'),
      email: form.get('email'),
      company: form.get('company'),
      website: form.get('website'),
      platform: form.get('platform'),
      budget: form.get('budget'),
      timeline: form.get('timeline'),
      projectTypes: form.getAll('projectTypes'),
      message: form.get('message'),
      consent: form.get('consent'),
    },
    site.leads
  );
  if (!valid) return json(422, { ok: false, errors });

  let utm;
  try {
    utm = JSON.parse(form.get('utm') || '{}');
  } catch {
    utm = {};
  }

  const payload = JSON.stringify({
    ...lead,
    source: String(form.get('source') || '').slice(0, 200),
    quiz: String(form.get('quiz') || '').slice(0, 200),
    country: request.cf?.country || request.headers.get('CF-IPCountry') || '',
    utm: typeof utm === 'object' && utm ? utm : {},
  });

  // Lead contents are personal data: log events, never the payload.
  if (!env.CMS_URL || !env.PA_SHARED_SECRET) {
    if (env.CMS_ALLOW_SEED !== 'false' && !env.CMS_URL) {
      // No WordPress yet (local development, or a site launched on seed content): keep the lead
      // in the retry queue so it is delivered once CMS_URL and PA_SHARED_SECRET are set.
      if (env.CONTENT) {
        await queueLead(env, payload, now);
        console.warn('[lead] CMS not configured: lead queued for delivery');
      } else {
        console.info('[lead] (dev) accepted; no CMS or KV configured, so it was not stored');
      }
      return json(200, { ok: true });
    }
    console.error('[lead] CMS_URL or PA_SHARED_SECRET missing');
    return json(503, { ok: false, formError: 'The form is temporarily unavailable. Please email me directly.' });
  }

  try {
    await forwardLead(env, payload, fetchImpl, now);
  } catch (error) {
    // Never lose a lead: park it and retry when WordPress is reachable again.
    console.error('[lead] forward failed, queued for retry', error?.message || error);
    if (env.CONTENT) {
      await queueLead(env, payload, now);
    } else {
      return json(502, {
        ok: false,
        formError: 'Your message could not be sent right now. Please try again in a minute or email me directly.',
      });
    }
  }

  return json(200, { ok: true });
}

const PENDING_TTL_SECONDS = 60 * 60 * 24 * 90;

function queueLead(env, payload, now) {
  return env.CONTENT.put(`${PENDING_PREFIX}${now}-${crypto.randomUUID()}`, payload, {
    expirationTtl: PENDING_TTL_SECONDS,
  });
}

const PENDING_PREFIX = 'lead:pending:';

async function forwardLead(env, payload, fetchImpl = fetch, now = Date.now()) {
  const ts = String(Math.floor(now / 1000));
  const response = await fetchImpl(`${env.CMS_URL.replace(/\/+$/, '')}/wp-json/pa/v1/leads`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-PA-Timestamp': ts,
      'X-PA-Signature': await sign(env.PA_SHARED_SECRET, ts, payload),
    },
    body: payload,
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`CMS responded ${response.status}`);
}

/** Re-send leads that were queued while WordPress was unreachable. */
export async function flushPendingLeads(env, fetchImpl = fetch) {
  if (!env.CONTENT || !env.CMS_URL || !env.PA_SHARED_SECRET) return 0;
  const { keys } = await env.CONTENT.list({ prefix: PENDING_PREFIX, limit: 50 });
  let sent = 0;
  for (const { name } of keys) {
    const payload = await env.CONTENT.get(name);
    if (!payload) continue;
    try {
      await forwardLead(env, payload, fetchImpl);
      await env.CONTENT.delete(name);
      sent++;
    } catch (error) {
      console.error('[lead] retry failed', error);
      break;
    }
  }
  return sent;
}
