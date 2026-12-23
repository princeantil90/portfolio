import { describe, expect, it } from 'vitest';
import { contentSecurityPolicy, securityHeaders } from '~/lib/headers.server';
import { readTheme, themeCookie } from '~/lib/theme.server';

const request = url => new Request(url);

describe('security headers', () => {
  it('locks scripts to the request nonce and forbids framing, plugins and foreign forms', () => {
    const csp = contentSecurityPolicy({ nonce: 'abc123' });
    expect(csp).toContain("script-src 'nonce-abc123' 'strict-dynamic'");
    expect(csp).not.toContain("'unsafe-inline' 'strict-dynamic'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("base-uri 'self'");
  });

  it('allows the CMS origin for images and API calls only when configured', () => {
    expect(contentSecurityPolicy({ nonce: 'n' })).not.toContain('cms.test');
    const csp = contentSecurityPolicy({ nonce: 'n', env: { CMS_URL: 'https://cms.test/wp/' } });
    expect(csp).toMatch(/img-src [^;]*https:\/\/cms\.test/);
    expect(csp).toMatch(/connect-src [^;]*https:\/\/cms\.test/);
    expect(contentSecurityPolicy({ nonce: 'n', env: { CMS_URL: 'not a url' } })).not.toContain('not a url');
  });

  it('sends HSTS on real hosts but not on localhost', () => {
    const live = securityHeaders({ nonce: 'n', request: request('https://princeantil.com/'), dev: false });
    expect(live['Strict-Transport-Security']).toBe('max-age=63072000; includeSubDomains; preload');
    expect(live['X-Frame-Options']).toBe('DENY');
    expect(live['Cache-Control']).toBe('private, no-cache');
    const local = securityHeaders({ nonce: 'n', request: request('http://localhost:3000/'), dev: false });
    expect(local['Strict-Transport-Security']).toBeUndefined();
  });

  it('only the dev server relaxes the script policy', () => {
    const prod = securityHeaders({ nonce: 'n', request: request('https://x.test/'), dev: false });
    expect(prod['Content-Security-Policy']).toContain("'strict-dynamic'");
    const dev = securityHeaders({ nonce: 'n', request: request('http://localhost/'), dev: true });
    expect(dev['Content-Security-Policy']).toContain("'unsafe-inline'");
  });
});

describe('theme cookie', () => {
  it('reads only known themes and falls back to the OS setting', () => {
    const withCookie = value => new Request('https://x.test/', { headers: { Cookie: value } });
    expect(readTheme(withCookie('a=1; theme=light'))).toBe('light');
    expect(readTheme(withCookie('theme=<script>'))).toBe('system');
    expect(readTheme(new Request('https://x.test/'))).toBe('system');
  });

  it('is HttpOnly, SameSite=Lax and Secure on HTTPS', () => {
    expect(themeCookie('dark')).toBe('theme=dark; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly; Secure');
    expect(themeCookie('dark', false)).not.toContain('Secure');
  });
});
