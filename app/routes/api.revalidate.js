/**
 * Webhook from WordPress: re-sync all content into KV.
 * Signed with HMAC-SHA256 over "<timestamp>.<body>" and rejected outside a 5-minute window.
 */
import { syncAll } from '~/lib/cms.server';
import { flushPendingLeads } from '~/lib/leads.server';
import { clientIp, hash, rateLimit, verify } from '~/lib/security.server';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

export async function action({ request, context }) {
  const env = context.cloudflare.env;
  if (request.method !== 'POST') return json({ ok: false }, 405);
  if (!env.PA_SHARED_SECRET || !env.CONTENT) return json({ ok: false }, 503);

  const { allowed } = await rateLimit(env.CONTENT, {
    key: `revalidate:${await hash(`${clientIp(request)}:${env.PA_SHARED_SECRET}`)}`,
    limit: 30,
    windowSeconds: 300,
  });
  if (!allowed) {
    console.warn('[revalidate] rejected: rate limit');
    return json({ ok: false }, 429);
  }

  const body = await request.text();
  if (body.length > 10_000) return json({ ok: false }, 413);
  const valid = await verify(
    env.PA_SHARED_SECRET,
    request.headers.get('X-PA-Timestamp'),
    body,
    request.headers.get('X-PA-Signature')
  );
  if (!valid) {
    // Logged so forged webhook attempts show in the host's runtime logs.
    console.warn('[revalidate] rejected: bad signature');
    return json({ ok: false }, 401);
  }

  const work = (async () => {
    try {
      const result = await syncAll(env);
      const flushed = await flushPendingLeads(env);
      console.info('[revalidate] synced', result.items, 'items; re-sent', flushed, 'queued leads');
    } catch (error) {
      console.error('[revalidate] sync failed', error);
    }
  })();
  if (context.cloudflare.ctx?.waitUntil) {
    context.cloudflare.ctx.waitUntil(work);
  } else {
    await work;
  }
  return json({ ok: true }, 202);
}

export function loader() {
  return json({ ok: false }, 405);
}
