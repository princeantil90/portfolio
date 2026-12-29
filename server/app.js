import { join } from 'node:path';
import express from 'express';

/**
 * Node (Hostinger) host for the React Router app.
 *
 * Routes read their settings from `context.cloudflare.env`, the shape Cloudflare Pages gives
 * them. On Node we build that same shape from process.env plus a file-backed KV store, so the
 * app code runs unchanged on either platform.
 */

// Headers Cloudflare adds to static files from cloudflare/_headers. Pages get theirs (including
// the CSP) from app/entry.server.jsx.
const STATIC_SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'X-Frame-Options': 'DENY',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
};

// The largest body any route accepts is the contact form's 20 KB.
const MAX_REQUEST_BODY = 64 * 1024;

/**
 * Routes read a whole body into memory before they can check its size, so cap it here. A declared
 * length is refused up front; a body sent without one is counted as it arrives.
 */
function limitRequestBody(req, res, next) {
  const tooLarge = () => res.status(413).set({ Connection: 'close', 'Cache-Control': 'no-store' }).end();
  if (Number(req.headers['content-length']) > MAX_REQUEST_BODY) return tooLarge();
  if (req.headers['transfer-encoding']) {
    const push = req.push;
    let size = req.readableLength;
    req.push = (chunk, encoding) => {
      size += chunk?.length ?? 0;
      if (size <= MAX_REQUEST_BODY) return push.call(req, chunk, encoding);
      if (!res.headersSent) tooLarge();
      req.destroy();
      return false;
    };
  }
  next();
}

const DAY = 'public, max-age=86400';
const CACHE_RULES = [
  [/^\/assets\//, 'public, max-age=31536000, immutable'],
  [/^\/(showcase|covers)\//, 'public, max-age=2592000, stale-while-revalidate=86400'],
  [/^\/(favicon\.(ico|svg)|apple-touch-icon\.png|icon-[^/]+\.png|og\.png)$/, DAY],
];

export function cacheControlFor(path) {
  for (const [pattern, value] of CACHE_RULES) if (pattern.test(path)) return value;
  return 'public, max-age=3600';
}

/** Settings for the app: every string from process.env, with the same defaults as wrangler.toml. */
export function nodeEnv(source = process.env) {
  const env = {};
  for (const [key, value] of Object.entries(source)) if (typeof value === 'string') env[key] = value;
  env.CMS_ALLOW_SEED ??= 'true';
  return env;
}

// Without these the site still renders (seed content), but leads cannot reach WordPress and the
// form has no Turnstile check. Listed by name at startup so it shows in the host's runtime logs.
const PRODUCTION_SETTINGS = ['CMS_URL', 'PA_SHARED_SECRET', 'TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY'];

export function missingSettings(env) {
  return PRODUCTION_SETTINGS.filter(name => !env[name]);
}

/** Leads are always kept, but someone has to hear about them: WordPress or the site's own SMTP. */
export function leadDeliveryWarning(env) {
  if (env.CMS_URL || (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS)) return null;
  return 'enquiries are queued but nobody is notified: set CMS_URL, or SMTP_HOST, SMTP_USER and SMTP_PASS';
}

/**
 * Re-send leads that were queued while WordPress was unreachable: soon after start, then every few
 * minutes. Returns a function that stops it.
 */
export function startLeadRetry(flush, { firstMs = 30_000, everyMs = 5 * 60_000 } = {}) {
  const run = () =>
    Promise.resolve()
      .then(flush)
      .then(sent => sent && console.info('[lead] re-sent', sent, 'queued leads'))
      .catch(error => console.error('[lead] retry failed', error?.message || error));
  const first = setTimeout(run, firstMs);
  const timer = setInterval(run, everyMs);
  first.unref?.();
  timer.unref?.();
  return () => {
    clearTimeout(first);
    clearInterval(timer);
  };
}

export function makeLoadContext({ env, kv }) {
  return {
    cloudflare: {
      env: { ...env, CONTENT: kv },
      ctx: {
        // Node keeps running after the response, so background work just needs its errors caught.
        waitUntil(promise) {
          Promise.resolve(promise).catch(error => console.error('[bg]', error));
        },
      },
    },
  };
}

/**
 * @param {object} options
 * @param {string} options.clientDir  build/client
 * @param {Function} options.handler  React Router request handler (req, res, next)
 * @param {boolean|number|string} options.trustProxy  Express "trust proxy" setting: how many
 *   proxies sit in front of Node, so the visitor's address can be read from X-Forwarded-For.
 */
export function createApp({ clientDir, handler, trustProxy = 1, canonicalHost = 'princeantil.com' }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', trustProxy);
  app.use(limitRequestBody);

  // The app's rate limits and lead records read the visitor IP from CF-Connecting-IP, which
  // only Cloudflare can set. Here a client could send it, so drop any incoming value and
  // replace it with the address the proxy reported.
  app.use((req, _res, next) => {
    delete req.headers['cf-ipcountry'];
    req.headers['cf-connecting-ip'] = req.ip || '0.0.0.0';
    next();
  });

  // One canonical host: www.<domain> answers with a permanent redirect to the bare domain. The target
  // comes from configuration, never from the request (Host/X-Forwarded-Host can be forged).
  app.use((req, res, next) => {
    if ((req.hostname || '').toLowerCase() !== `www.${canonicalHost}`) return next();
    res.redirect(301, `https://${canonicalHost}${req.originalUrl}`);
  });

  // One URL per page: /work/ answers with a permanent redirect to /work (query kept).
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const [path, query] = req.originalUrl.split(/\?(.*)/s);
    // The lookbehind below keeps the match linear on a long run of slashes.
    // Leave anything a browser could read as another host (//x, /\x) to the router's 404.
    if (path.length < 2 || !path.endsWith('/') || /^\/[/\\]/.test(path)) return next();
    res.redirect(301, `${path.replace(/(?<!\/)\/+$/, '')}${query !== undefined ? `?${query}` : ''}`);
  });

  // Uptime monitors and the host's health checks: cheap, uncached, never renders a page.
  app.get('/healthz', (_req, res) => {
    res.set('Cache-Control', 'no-store').json({ ok: true });
  });

  // Cloudflare-only config files in the build output are not public.
  app.use(/^\/_(headers|redirects|routes\.json)$/, (_req, res) => res.status(404).end());

  const staticOptions = {
    index: false,
    redirect: false,
    dotfiles: 'ignore',
    fallthrough: true,
    setHeaders(res, filePath) {
      const path = filePath.slice(clientDir.length).replaceAll('\\', '/');
      for (const [name, value] of Object.entries(STATIC_SECURITY)) res.setHeader(name, value);
      res.setHeader('Cache-Control', cacheControlFor(path));
    },
  };
  // security.txt and other /.well-known files are public; every other dotfile stays hidden.
  app.use('/.well-known', express.static(join(clientDir, '.well-known'), staticOptions));
  app.use(express.static(clientDir, staticOptions));

  app.all('/{*path}', handler);
  return app;
}
