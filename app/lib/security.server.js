/**
 * Edge security primitives: HMAC signing, Turnstile verification, rate limiting.
 * Everything uses Web Crypto so it runs natively on Cloudflare Workers.
 */

const encoder = new TextEncoder();
export const MAX_CLOCK_SKEW = 300; // seconds

async function hmacKey(secret) {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

const toHex = buffer =>
  [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('');

const fromHex = hex => {
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2) return null;
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return bytes;
};

export function assertSecret(secret) {
  if (typeof secret !== 'string' || secret.length < 32) {
    throw new Error('PA_SHARED_SECRET must be at least 32 characters');
  }
}

/** Returns "sha256=<hex>" over `${timestamp}.${body}`, matching the WordPress plugin. */
export async function sign(secret, timestamp, body) {
  assertSecret(secret);
  const key = await hmacKey(secret);
  const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(`${timestamp}.${body}`));
  return `sha256=${toHex(mac)}`;
}

/** Constant-time check of a hex HMAC-SHA256 over an arbitrary message (no freshness window). */
export async function verifyMac(secret, message, hex) {
  if (typeof secret !== 'string' || secret.length < 32) return false;
  if (!/^[0-9a-f]{64}$/i.test(String(hex || ''))) return false;
  const key = await hmacKey(secret);
  return crypto.subtle.verify('HMAC', key, fromHex(hex), encoder.encode(String(message)));
}

/** Constant-time verification with a freshness window. */
export async function verify(secret, timestamp, body, signature, now = Date.now()) {
  if (typeof secret !== 'string' || secret.length < 32) return false;
  if (!/^\d{1,12}$/.test(String(timestamp))) return false;
  if (Math.abs(now / 1000 - Number(timestamp)) > MAX_CLOCK_SKEW) return false;
  const match = /^sha256=([0-9a-f]{64})$/i.exec(String(signature || ''));
  if (!match) return false;
  const bytes = fromHex(match[1]);
  if (!bytes) return false;
  const key = await hmacKey(secret);
  return crypto.subtle.verify('HMAC', key, bytes, encoder.encode(`${timestamp}.${body}`));
}

export function clientIp(request) {
  // Set by Cloudflare's edge, or on Node by server/app.js from the proxy-reported address
  // (any client-sent value is replaced there), so clients cannot spoof it on either host.
  return (request.headers.get('CF-Connecting-IP') || '0.0.0.0').slice(0, 64);
}

/**
 * Verify a Cloudflare Turnstile token server-side.
 * https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
 */
export async function verifyTurnstile({ secret, token, ip, fetchImpl = fetch }) {
  if (!secret) return { success: false, reason: 'not-configured' };
  if (!token || typeof token !== 'string' || token.length > 2048) {
    return { success: false, reason: 'missing-token' };
  }
  const body = new FormData();
  body.append('secret', secret);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  try {
    const response = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(5000),
    });
    const result = await response.json();
    return { success: result.success === true, reason: result['error-codes']?.join(',') };
  } catch {
    return { success: false, reason: 'verify-failed' };
  }
}

/**
 * Fixed-window rate limiter backed by KV. KV is eventually consistent, so this is a soft limit
 * that complements (not replaces) a Cloudflare WAF rate-limiting rule on POST /contact.
 */
export async function rateLimit(kv, { key, limit, windowSeconds, now = Date.now() }) {
  if (!kv) return { allowed: true, remaining: limit };
  const windowId = Math.floor(now / 1000 / windowSeconds);
  const bucket = `rl:${key}:${windowId}`;
  const current = Number(await kv.get(bucket)) || 0;
  if (current >= limit) return { allowed: false, remaining: 0 };
  await kv.put(bucket, String(current + 1), { expirationTtl: Math.max(60, windowSeconds * 2) });
  return { allowed: true, remaining: limit - current - 1 };
}

/** SHA-256 hex digest, used to avoid storing raw IPs in rate-limit keys. */
export async function hash(value) {
  return toHex(await crypto.subtle.digest('SHA-256', encoder.encode(String(value))));
}
