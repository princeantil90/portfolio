import { describe, expect, it, vi } from 'vitest';
import { action } from '~/routes/api.revalidate';
import { sign } from '~/lib/security.server';
import { memoryKV, SECRET } from './helpers';

const call = (env, { body = '{}', timestamp, signature, ip = '203.0.113.9' } = {}) =>
  action({
    request: new Request('https://site.test/api/revalidate', {
      method: 'POST',
      headers: {
        'CF-Connecting-IP': ip,
        ...(timestamp ? { 'X-PA-Timestamp': timestamp } : {}),
        ...(signature ? { 'X-PA-Signature': signature } : {}),
      },
      body,
    }),
    context: { cloudflare: { env, ctx: { waitUntil() {} } } },
  });

describe('revalidate webhook', () => {
  it('rejects and logs an unsigned call without logging the secret or IP', async () => {
    const env = { PA_SHARED_SECRET: SECRET, CONTENT: memoryKV() };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const res = await call(env, { timestamp: String(Math.floor(Date.now() / 1000)), signature: 'bad' });
      expect(res.status).toBe(401);
      const logged = warn.mock.calls.map(args => args.join(' ')).join('\n');
      expect(logged).toMatch(/\[revalidate\] rejected: bad signature/);
      expect(logged).not.toContain(SECRET);
      expect(logged).not.toContain('203.0.113.9');
    } finally {
      warn.mockRestore();
    }
  });

  it('rate-limits and logs a flood', async () => {
    const env = { PA_SHARED_SECRET: SECRET, CONTENT: memoryKV() };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const statuses = [];
      for (let i = 0; i < 31; i++) statuses.push((await call(env)).status);
      expect(statuses.at(-1)).toBe(429);
      expect(warn.mock.calls.map(args => args.join(' ')).join('\n')).toMatch(/\[revalidate\] rejected: rate limit/);
    } finally {
      warn.mockRestore();
    }
  });

  it('accepts a correctly signed call', async () => {
    const env = { PA_SHARED_SECRET: SECRET, CONTENT: memoryKV() };
    const body = '{}';
    const timestamp = String(Math.floor(Date.now() / 1000));
    const res = await call(env, { body, timestamp, signature: await sign(SECRET, timestamp, body) });
    expect(res.status).toBe(202);
  });
});
