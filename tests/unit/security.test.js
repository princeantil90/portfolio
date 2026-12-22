import { describe, expect, it, vi } from 'vitest';
import { clientIp, hash, rateLimit, sign, verify, verifyMac, verifyTurnstile } from '~/lib/security.server';
import { memoryKV, SECRET } from './helpers';

describe('HMAC signing', () => {
  const now = Date.now();
  const ts = String(Math.floor(now / 1000));

  it('round-trips', async () => {
    const sig = await sign(SECRET, ts, '{"a":1}');
    expect(sig).toMatch(/^sha256=[0-9a-f]{64}$/);
    expect(await verify(SECRET, ts, '{"a":1}', sig, now)).toBe(true);
  });

  it('rejects a tampered body, wrong secret, or stale timestamp', async () => {
    const sig = await sign(SECRET, ts, 'body');
    expect(await verify(SECRET, ts, 'body!', sig, now)).toBe(false);
    expect(await verify(`${SECRET}x`, ts, 'body', sig, now)).toBe(false);
    expect(await verify(SECRET, ts, 'body', sig, now + 301_000)).toBe(false);
  });

  it('rejects malformed signatures and short secrets', async () => {
    expect(await verify(SECRET, ts, 'b', 'sha256=zz', now)).toBe(false);
    expect(await verify(SECRET, ts, 'b', undefined, now)).toBe(false);
    expect(await verify('short', ts, 'b', 'sha256=' + '0'.repeat(64), now)).toBe(false);
    await expect(sign('short', ts, 'b')).rejects.toThrow();
  });

  it('verifyMac checks arbitrary messages', async () => {
    const mac = (await sign(SECRET, 'form', '1800000000000')).slice(7);
    expect(await verifyMac(SECRET, 'form.1800000000000', mac)).toBe(true);
    expect(await verifyMac(SECRET, 'form.1800000000001', mac)).toBe(false);
  });
});

describe('clientIp', () => {
  it('trusts only CF-Connecting-IP', () => {
    const spoofed = new Request('https://x.test', { headers: { 'X-Forwarded-For': '6.6.6.6' } });
    expect(clientIp(spoofed)).toBe('0.0.0.0');
    const real = new Request('https://x.test', { headers: { 'CF-Connecting-IP': '1.2.3.4' } });
    expect(clientIp(real)).toBe('1.2.3.4');
  });
});

describe('rateLimit', () => {
  it('allows up to the limit per window, then blocks', async () => {
    const kv = memoryKV();
    const opts = { key: 'k', limit: 3, windowSeconds: 60, now: 1_000_000 };
    for (let i = 0; i < 3; i++) expect((await rateLimit(kv, opts)).allowed).toBe(true);
    expect((await rateLimit(kv, opts)).allowed).toBe(false);
    expect((await rateLimit(kv, { ...opts, now: 1_000_000 + 61_000 })).allowed).toBe(true);
  });
});

describe('verifyTurnstile', () => {
  it('fails closed without a token or when Cloudflare is unreachable', async () => {
    expect((await verifyTurnstile({ secret: 's', token: '' })).success).toBe(false);
    const down = vi.fn().mockRejectedValue(new Error('offline'));
    expect((await verifyTurnstile({ secret: 's', token: 't', fetchImpl: down })).success).toBe(false);
  });

  it('passes when Cloudflare says success', async () => {
    const ok = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true })));
    expect((await verifyTurnstile({ secret: 's', token: 't', fetchImpl: ok })).success).toBe(true);
  });
});

it('hash is a stable hex digest', async () => {
  expect(await hash('a')).toBe(await hash('a'));
  expect(await hash('a')).toMatch(/^[0-9a-f]{64}$/);
});
