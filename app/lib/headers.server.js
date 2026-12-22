/**
 * HTTP security headers for every HTML response, including a nonce-based Content Security Policy.
 */

const origin = url => {
  try {
    return url ? new URL(url).origin : '';
  } catch {
    return '';
  }
};

const GOOGLE = [
  'https://www.googletagmanager.com',
  'https://*.google-analytics.com',
  'https://*.analytics.google.com',
  'https://*.g.doubleclick.net',
];
const CLARITY = ['https://*.clarity.ms', 'https://c.bing.com'];
const LINKEDIN = ['https://px.ads.linkedin.com', 'https://snap.licdn.com'];
const META = ['https://connect.facebook.net', 'https://www.facebook.com'];
const TURNSTILE = 'https://challenges.cloudflare.com';
const BOOKING = ['https://cal.com', 'https://app.cal.com', 'https://calendly.com'];

export function contentSecurityPolicy({ env = {}, nonce }) {
  const cms = [origin(env.CMS_URL), origin(env.CMS_MEDIA_URL)].filter(Boolean);
  const directives = {
    'default-src': ["'self'"],
    // strict-dynamic: only nonce'd scripts run, and they may load their own dependencies (gtag, Turnstile).
    'script-src': [`'nonce-${nonce}'`, "'strict-dynamic'", "'wasm-unsafe-eval'", "'self'", 'https:'],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:', ...cms, ...GOOGLE, ...CLARITY, ...LINKEDIN, ...META],
    'media-src': ["'self'", 'blob:', ...cms],
    'font-src': ["'self'"],
    'connect-src': ["'self'", ...cms, ...GOOGLE, ...CLARITY, ...LINKEDIN, ...META, TURNSTILE],
    'frame-src': [TURNSTILE, ...BOOKING, 'https://www.googletagmanager.com'],
    'worker-src': ["'self'", 'blob:'],
    'manifest-src': ["'self'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
    'upgrade-insecure-requests': [],
  };
  return Object.entries(directives)
    .map(([name, values]) => [name, ...values].join(' '))
    .join('; ');
}

export function securityHeaders({ env = {}, nonce, request, dev = import.meta.env?.DEV }) {
  const host = request ? new URL(request.url).hostname : '';
  const isLocalHost = host === 'localhost' || host === '127.0.0.1';
  const headers = {
    'Content-Security-Policy': contentSecurityPolicy({ env, nonce }),
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Origin-Agent-Cluster': '?1',
    'X-DNS-Prefetch-Control': 'on',
    Vary: 'Cookie',
    'Cache-Control': 'private, no-cache',
  };
  // HSTS would pin localhost to HTTPS in the developer's browser, so skip it there.
  if (!isLocalHost) {
    headers['Strict-Transport-Security'] = 'max-age=63072000; includeSubDomains; preload';
  }
  if (dev) {
    // Only the Vite dev server (never a production build) relaxes CSP, because its HMR client injects inline scripts.
    headers['Content-Security-Policy'] = headers['Content-Security-Policy']
      .replace("'strict-dynamic'", "'unsafe-inline'")
      .replace(`'nonce-${nonce}' `, '');
  }
  return headers;
}
