import { beforeEach, describe, expect, it, vi } from 'vitest';
import seed from '../../wordpress/pa-headless/seed/seed.json';
import { clearMemory } from '~/lib/cms.server';
import { flushPendingLeads, formToken, readFormStart, submitLead } from '~/lib/leads.server';
import { seedToSite } from '~/lib/seed-adapter';
import { verify } from '~/lib/security.server';
import { memoryKV, SECRET } from './helpers';

const NOW = Date.now();

function makeEnv(overrides = {}) {
  const CONTENT = memoryKV({ 'cms:site': JSON.stringify(seedToSite(seed)) });
  return { CONTENT, CMS_URL: 'https://cms.test', PA_SHARED_SECRET: SECRET, CMS_ALLOW_SEED: 'false', ...overrides };
}

async function makeRequest(env, fields = {}, { ip = '203.0.113.9', startedAgo = 15_000 } = {}) {
  const body = new URLSearchParams({
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    message: 'We want AI catalog enrichment for 40k SKUs on Adobe Commerce.',
    consent: 'on',
    t: await formToken(env, NOW - startedAgo),
    'cf-turnstile-response': 'token',
    utm: JSON.stringify({ utm_source: 'linkedin' }),
    ...fields,
  });
  return new Request('https://site.test/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'CF-Connecting-IP': ip },
    body,
  });
}

const okFetch = () => vi.fn().mockResolvedValue(new Response('{}', { status: 201 }));

beforeEach(() => clearMemory());

describe('form timer token', () => {
  it('cannot be forged or replayed from the future', async () => {
    const env = makeEnv();
    const token = await formToken(env, NOW - 5000);
    expect(await readFormStart(env, token, NOW)).toBe(NOW - 5000);
    const [ts, mac] = token.split('.');
    expect(await readFormStart(env, `${Number(ts) - 60_000}.${mac}`, NOW)).toBeNull(); // forged earlier time
    expect(await readFormStart(env, ts, NOW)).toBeNull(); // missing signature
    expect(await readFormStart(env, await formToken(env, NOW + 60_000), NOW)).toBeNull(); // future
    expect(await readFormStart(env, await formToken(env, NOW - 2 * 86_400_000), NOW)).toBeNull(); // too old
  });
});

describe('submitLead', () => {
  it('forwards a valid lead to WordPress with a verifiable signature', async () => {
    const env = makeEnv();
    const fetchImpl = okFetch();
    const res = await submitLead({ request: await makeRequest(env), env, fetchImpl, now: NOW });
    expect(res).toEqual({ status: 200, body: { ok: true } });
    const [url, init] = fetchImpl.mock.calls.at(-1);
    expect(url).toBe('https://cms.test/wp-json/pa/v1/leads');
    const valid = await verify(SECRET, init.headers['X-PA-Timestamp'], init.body, init.headers['X-PA-Signature'], NOW);
    expect(valid).toBe(true);
    const payload = JSON.parse(init.body);
    expect(payload).toMatchObject({ name: 'Ada Lovelace', email: 'ada@example.com', utm: { source: 'linkedin' } }); // the bare names WordPress reads
  });

  it('silently drops honeypot hits without contacting WordPress', async () => {
    const env = makeEnv();
    const fetchImpl = okFetch();
    const res = await submitLead({ request: await makeRequest(env, { fax: 'spam' }), env, fetchImpl, now: NOW });
    expect(res.body.ok).toBe(true);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('silently drops instant (scripted) submissions', async () => {
    const env = makeEnv();
    const fetchImpl = okFetch();
    const res = await submitLead({ request: await makeRequest(env, {}, { startedAgo: 200 }), env, fetchImpl, now: NOW });
    expect(res.body.ok).toBe(true);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('asks a human with an expired form to resend instead of losing the lead', async () => {
    const env = makeEnv();
    const fetchImpl = okFetch();
    const res = await submitLead({ request: await makeRequest(env, { t: 'garbage' }), env, fetchImpl, now: NOW });
    expect(res.status).toBe(400);
    expect(res.body.formError).toMatch(/expired/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('rate-limits floods from one IP (bot attack)', async () => {
    const env = makeEnv();
    const fetchImpl = okFetch();
    const statuses = [];
    for (let i = 0; i < 7; i++) {
      statuses.push((await submitLead({ request: await makeRequest(env), env, fetchImpl, now: NOW })).status);
    }
    expect(statuses.slice(0, 5)).toEqual([200, 200, 200, 200, 200]);
    expect(statuses.slice(5)).toEqual([429, 429]);
    // A different visitor is unaffected.
    const other = await submitLead({ request: await makeRequest(env, {}, { ip: '198.51.100.7' }), env, fetchImpl, now: NOW });
    expect(other.status).toBe(200);
  });

  it('@regression logs rate-limited submissions without the visitor IP', async () => {
    const env = makeEnv();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      for (let i = 0; i < 6; i++) await submitLead({ request: await makeRequest(env), env, fetchImpl: okFetch(), now: NOW });
      const logged = warn.mock.calls.map(args => args.join(' ')).join('\n');
      expect(logged).toMatch(/\[lead\] rate limited \(burst\)/);
      expect(logged).not.toContain('203.0.113.9');
    } finally {
      warn.mockRestore();
    }
  });

  it('does not store raw IP addresses in rate-limit keys', async () => {
    const env = makeEnv();
    await submitLead({ request: await makeRequest(env), env, fetchImpl: okFetch(), now: NOW });
    const keys = [...env.CONTENT.store.keys()].join(' ');
    expect(keys).not.toContain('203.0.113.9');
  });

  it('rejects oversized bodies', async () => {
    const env = makeEnv();
    const res = await submitLead({ request: await makeRequest(env, { message: 'x'.repeat(30_000) }), env, fetchImpl: okFetch(), now: NOW });
    expect(res.status).toBe(413);
  });

  it('requires Turnstile when configured', async () => {
    const env = makeEnv({ TURNSTILE_SECRET_KEY: 'secret' });
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: false })));
    const res = await submitLead({ request: await makeRequest(env), env, fetchImpl, now: NOW });
    expect(res.status).toBe(400);
    expect(fetchImpl).toHaveBeenCalledTimes(1); // only the Turnstile check, nothing forwarded
  });

  it('returns field errors for invalid input', async () => {
    const env = makeEnv();
    const res = await submitLead({ request: await makeRequest(env, { email: 'nope' }), env, fetchImpl: okFetch(), now: NOW });
    expect(res.status).toBe(422);
    expect(res.body.errors.email).toBeTruthy();
  });

  it('queues the lead when WordPress is down and re-sends it later', async () => {
    const env = makeEnv();
    const down = vi.fn().mockResolvedValue(new Response('fail', { status: 503 }));
    const res = await submitLead({ request: await makeRequest(env), env, fetchImpl: down, now: NOW });
    expect(res.body.ok).toBe(true);
    const pending = () => [...env.CONTENT.store.keys()].filter(k => k.startsWith('lead:pending:'));
    expect(pending()).toHaveLength(1);

    const up = okFetch();
    expect(await flushPendingLeads(env, up)).toBe(1);
    expect(pending()).toHaveLength(0);
    expect(JSON.parse(up.mock.calls[0][1].body).email).toBe('ada@example.com');
  });

  it('@regression two retries at once deliver a queued lead only once', async () => {
    const env = makeEnv();
    const down = vi.fn().mockResolvedValue(new Response('fail', { status: 503 }));
    await submitLead({ request: await makeRequest(env), env, fetchImpl: down, now: NOW });
    const up = okFetch();
    const sent = await Promise.all([flushPendingLeads(env, up), flushPendingLeads(env, up)]);
    expect(sent).toEqual([1, 0]);
    expect(up).toHaveBeenCalledTimes(1);
  });

  it('@regression stores only known attribution keys, each capped, so a queued lead stays deliverable', async () => {
    const env = makeEnv({ CMS_URL: undefined, CMS_ALLOW_SEED: undefined });
    const utm = JSON.stringify({ source: 'x'.repeat(5000), junk: 'y'.repeat(9000), campaign: 'launch' });
    await submitLead({ request: await makeRequest(env, { utm }), env, fetchImpl: vi.fn(), now: NOW });
    const key = [...env.CONTENT.store.keys()].find(k => k.startsWith('lead:pending:'));
    const stored = JSON.parse(env.CONTENT.store.get(key)).utm;
    expect(Object.keys(stored).sort()).toEqual(['campaign', 'source']);
    expect(stored.source).toHaveLength(120);
  });

  it('@regression a lead WordPress always rejects does not hold back the ones behind it', async () => {
    const env = makeEnv();
    await env.CONTENT.put('lead:pending:1', JSON.stringify({ email: 'bad@example.com' }));
    await env.CONTENT.put('lead:pending:2', JSON.stringify({ email: 'good@example.com' }));
    const fetchImpl = vi.fn(async (_url, init) =>
      JSON.parse(init.body).email === 'bad@example.com' ? new Response('no', { status: 403 }) : new Response('{}', { status: 200 })
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await flushPendingLeads(env, fetchImpl)).toBe(1);
    const pending = [...env.CONTENT.store.keys()].filter(k => k.startsWith('lead:pending:'));
    expect(pending).toEqual(['lead:pending:1']);
  });

  it('@regression keeps leads (and does not log them) when WordPress is not configured yet', async () => {
    // Production before the CMS exists: seed content on, no CMS_URL. The lead must be kept, not just logged.
    const env = makeEnv({ CMS_URL: undefined, CMS_ALLOW_SEED: undefined });
    const logs = [];
    const spies = ['info', 'log', 'warn', 'error'].map(level =>
      vi.spyOn(console, level).mockImplementation((...args) => logs.push(args.join(' ')))
    );
    const fetchImpl = vi.fn();
    const res = await submitLead({ request: await makeRequest(env), env, fetchImpl, now: NOW });
    spies.forEach(spy => spy.mockRestore());

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(fetchImpl).not.toHaveBeenCalled();
    const pending = [...env.CONTENT.store.keys()].filter(k => k.startsWith('lead:pending:'));
    expect(pending).toHaveLength(1);
    expect(JSON.parse(env.CONTENT.store.get(pending[0])).email).toBe('ada@example.com');
    expect(logs.join('\n')).not.toContain('ada@example.com');
    expect(logs.join('\n')).not.toContain('Ada Lovelace');

    // Once WordPress is connected, the queued lead is delivered.
    const up = okFetch();
    const connected = { ...env, CMS_URL: 'https://cms.test' };
    expect(await flushPendingLeads(connected, up)).toBe(1);
  });

  describe('emails when WordPress is not connected', () => {
    const SMTP = { SMTP_HOST: 'smtp.test', SMTP_USER: 'hello@princeantil.com', SMTP_PASS: 'x' };
    const noCms = (extra = {}) => makeEnv({ CMS_URL: undefined, CMS_ALLOW_SEED: undefined, ...SMTP, ...extra });
    const outbox = () => {
      const sent = [];
      return { sent, transport: { sendMail: async mail => sent.push(mail) } };
    };
    async function send(env, mail, fields) {
      const background = [];
      const res = await submitLead({
        request: await makeRequest(env, fields),
        env,
        fetchImpl: vi.fn(),
        now: NOW,
        mailTransport: mail.transport,
        waitUntil: p => background.push(p),
      });
      await Promise.all(background);
      return res;
    }
    const pendingLeads = env =>
      [...env.CONTENT.store.entries()].filter(([k]) => k.startsWith('lead:pending:')).map(([, v]) => JSON.parse(v));

    it('notifies the owner, keeps the lead queued and marks it as already notified', async () => {
      const env = noCms();
      const mail = outbox();
      const res = await send(env, mail);
      expect(res.status).toBe(200);
      expect(mail.sent).toHaveLength(1);
      expect(mail.sent[0].to).toBe(seed.settings.email);
      expect(mail.sent[0].replyTo.address).toBe('ada@example.com');
      const [queued] = pendingLeads(env);
      expect(queued.email).toBe('ada@example.com');
      // WordPress skips its own email for leads that were already notified when it receives them later.
      expect(queued.notified).toBe(true);
    });

    it('sends notifications to LEAD_NOTIFY_EMAIL when it is set', async () => {
      const env = noCms({ LEAD_NOTIFY_EMAIL: 'leads@princeantil.com' });
      const mail = outbox();
      await send(env, mail);
      expect(mail.sent[0].to).toBe('leads@princeantil.com');
    });

    it('sends the visitor one confirmation a day at most, and only when switched on', async () => {
      const off = outbox();
      await send(noCms(), off);
      expect(off.sent.map(m => m.to)).not.toContain('ada@example.com');

      const env = noCms({ LEAD_AUTOREPLY: '1' });
      const on = outbox();
      await send(env, on);
      await send(env, on, { message: 'A second message with enough detail in it.' });
      expect(on.sent.filter(m => m.to === 'ada@example.com')).toHaveLength(1);
      expect(on.sent.filter(m => m.to === seed.settings.email)).toHaveLength(2);
    });

    it('still accepts and keeps the lead when the mail server fails, without logging personal data', async () => {
      const env = noCms();
      const logs = [];
      const spies = ['info', 'log', 'warn', 'error'].map(level =>
        vi.spyOn(console, level).mockImplementation((...args) => logs.push(args.join(' ')))
      );
      const res = await send(env, { transport: { sendMail: async () => Promise.reject(new Error('535 auth failed')) } });
      spies.forEach(spy => spy.mockRestore());
      expect(res.status).toBe(200);
      const [queued] = pendingLeads(env);
      expect(queued.email).toBe('ada@example.com');
      expect(queued.notified).toBeUndefined();
      expect(logs.join('\n')).toMatch(/\[mail\] notification failed/);
      expect(logs.join('\n')).not.toContain('ada@example.com');
    });

    it('@regression emails the owner when WordPress is connected but down, and WordPress is told', async () => {
      const env = makeEnv(SMTP);
      const mail = outbox();
      const background = [];
      const res = await submitLead({
        request: await makeRequest(env),
        env,
        fetchImpl: vi.fn().mockResolvedValue(new Response('fail', { status: 503 })),
        now: NOW,
        mailTransport: mail.transport,
        waitUntil: p => background.push(p),
      });
      await Promise.all(background);
      expect(res.body.ok).toBe(true);
      expect(mail.sent.map(m => m.to)).toEqual([seed.settings.email]);
      expect(pendingLeads(env)).toHaveLength(1);
      expect(pendingLeads(env)[0].notified).toBe(true);
    });

    it('@regression does not queue a lead again if a retry delivered it while the email was sending', async () => {
      const env = noCms();
      const transport = {
        sendMail: async () => {
          for (const key of env.CONTENT.store.keys()) if (key.startsWith('lead:pending:')) env.CONTENT.store.delete(key);
        },
      };
      await send(env, { transport });
      expect(pendingLeads(env)).toHaveLength(0);
    });

    it('sends nothing itself when WordPress is connected (WordPress sends the emails)', async () => {
      const env = makeEnv(SMTP);
      const mail = outbox();
      const background = [];
      await submitLead({
        request: await makeRequest(env),
        env,
        fetchImpl: okFetch(),
        now: NOW,
        mailTransport: mail.transport,
        waitUntil: p => background.push(p),
      });
      await Promise.all(background);
      expect(mail.sent).toEqual([]);
    });
  });

  it('rejects non-POST methods', async () => {
    const env = makeEnv();
    const res = await submitLead({ request: new Request('https://site.test/contact'), env, now: NOW });
    expect(res.status).toBe(405);
  });
});
