import { spawn } from 'node:child_process';
import { request as httpRequest } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFileKV } from '../../server/kv-store.js';
import {
  createApp,
  leadDeliveryWarning,
  makeLoadContext,
  missingSettings,
  nodeEnv,
  startLeadRetry,
} from '../../server/app.js';

const dir = () => mkdtempSync(join(tmpdir(), 'pa-node-'));

describe('queued lead retry', () => {
  it('@regression retries soon after start and then on a timer, surviving failures', async () => {
    vi.useFakeTimers();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const flush = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValue(0);
    const stop = startLeadRetry(flush, { firstMs: 10, everyMs: 100 });
    try {
      await vi.advanceTimersByTimeAsync(10);
      expect(flush).toHaveBeenCalledTimes(1);
      expect(error).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(200);
      expect(flush).toHaveBeenCalledTimes(3);
      stop();
      await vi.advanceTimersByTimeAsync(500);
      expect(flush).toHaveBeenCalledTimes(3);
    } finally {
      stop();
      error.mockRestore();
      vi.useRealTimers();
    }
  });
});

describe('file-backed KV store', () => {
  it('@regression never logs the contents of an unreadable store (queued leads)', () => {
    const file = join(dir(), 'kv.json');
    writeFileSync(file, 'ada@example.com {');
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    createFileKV({ file });
    const logged = error.mock.calls.flat().join(' ');
    error.mockRestore();
    expect(logged).toMatch(/ignoring unreadable store/);
    expect(logged).not.toContain('ada@');
  });

  it('stores text and JSON values like Workers KV', async () => {
    const kv = createFileKV({ file: join(dir(), 'kv.json') });
    await kv.put('cms:site', JSON.stringify({ name: 'x' }));
    expect(await kv.get('cms:site')).toBe('{"name":"x"}');
    expect(await kv.get('cms:site', { type: 'json' })).toEqual({ name: 'x' });
    expect(await kv.get('missing')).toBeNull();
    expect(await kv.get('missing', { type: 'json' })).toBeNull();
  });

  it('@regression writes the file (queued leads) readable by its owner only', async () => {
    const file = join(dir(), 'kv.json');
    const kv = createFileKV({ file });
    await kv.put('lead:pending:1', '{}');
    await kv.flush();
    expect(statSync(file).mode & 0o777).toBe(0o600);
  });

  it('expires keys after expirationTtl seconds', async () => {
    let now = 1_000_000;
    const kv = createFileKV({ file: join(dir(), 'kv.json'), now: () => now });
    await kv.put('rl:a', '3', { expirationTtl: 60 });
    expect(await kv.get('rl:a')).toBe('3');
    now += 61_000;
    expect(await kv.get('rl:a')).toBeNull();
  });

  it('lists keys by prefix in order, pages with a cursor, and deletes', async () => {
    const kv = createFileKV({ file: join(dir(), 'kv.json') });
    for (const k of ['cms:post:b', 'cms:post:a', 'lead:pending:1', 'cms:page:c']) await kv.put(k, '1');
    const all = await kv.list({ prefix: 'cms:' });
    expect(all.keys.map(k => k.name)).toEqual(['cms:page:c', 'cms:post:a', 'cms:post:b']);
    expect(all.list_complete).toBe(true);

    const first = await kv.list({ prefix: 'cms:', limit: 2 });
    expect(first.keys).toHaveLength(2);
    expect(first.list_complete).toBe(false);
    const rest = await kv.list({ prefix: 'cms:', limit: 2, cursor: first.cursor });
    expect(rest.keys.map(k => k.name)).toEqual(['cms:post:b']);
    expect(rest.list_complete).toBe(true);

    await kv.delete('cms:post:a');
    expect(await kv.get('cms:post:a')).toBeNull();
  });

  it('survives a restart, so queued leads are not lost', async () => {
    const file = join(dir(), 'kv.json');
    const kv = createFileKV({ file });
    await kv.put('lead:pending:1', '{"email":"a@b.co"}', { expirationTtl: 3600 });
    await kv.flush();
    const again = createFileKV({ file });
    expect(await again.get('lead:pending:1')).toBe('{"email":"a@b.co"}');
  });

  it('starts empty instead of crashing on a corrupt file', async () => {
    const file = join(dir(), 'kv.json');
    writeFileSync(file, '{not json');
    const kv = createFileKV({ file });
    expect(await kv.get('x')).toBeNull();
    await kv.put('x', '1');
    await kv.flush();
    expect(JSON.parse(readFileSync(file, 'utf8')).x.value).toBe('1');
  });
});

describe('Node load context', () => {
  it('exposes env and KV where routes expect context.cloudflare', () => {
    const kv = {};
    const ctx = makeLoadContext({ env: { CMS_URL: 'https://cms.test' }, kv });
    expect(ctx.cloudflare.env.CMS_URL).toBe('https://cms.test');
    expect(ctx.cloudflare.env.CONTENT).toBe(kv);
    expect(typeof ctx.cloudflare.ctx.waitUntil).toBe('function');
  });

  it('waitUntil swallows background failures', async () => {
    const ctx = makeLoadContext({ env: {}, kv: {} });
    expect(() => ctx.cloudflare.ctx.waitUntil(Promise.reject(new Error('boom')))).not.toThrow();
  });

  it('nodeEnv keeps string settings and defaults seed content on', () => {
    const env = nodeEnv({ CMS_URL: 'https://cms.test', PATH: '/bin', CMS_ALLOW_SEED: undefined });
    expect(env.CMS_URL).toBe('https://cms.test');
    expect(env.CMS_ALLOW_SEED).toBe('true');
    expect(nodeEnv({ CMS_ALLOW_SEED: 'false' }).CMS_ALLOW_SEED).toBe('false');
  });
});

describe('startup settings check', () => {
  it('names the settings production still needs, never their values', () => {
    expect(missingSettings({})).toEqual(['CMS_URL', 'PA_SHARED_SECRET', 'TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY']);
    const all = { CMS_URL: 'https://cms.test', PA_SHARED_SECRET: 'x', TURNSTILE_SITE_KEY: 'y', TURNSTILE_SECRET_KEY: 'z' };
    expect(missingSettings(all)).toEqual([]);
  });

  it('warns at startup when enquiries would be stored but nobody told about them', () => {
    expect(leadDeliveryWarning({})).toMatch(/nobody is notified/);
    expect(leadDeliveryWarning({ CMS_URL: 'https://cms.test' })).toBeNull();
    expect(leadDeliveryWarning({ SMTP_HOST: 'smtp.test', SMTP_USER: 'a', SMTP_PASS: 'b' })).toBeNull();
    expect(leadDeliveryWarning({ SMTP_HOST: 'smtp.test' })).toMatch(/nobody is notified/);
  });
});

describe('Node HTTP app', () => {
  let server;
  afterEach(() => server?.close());

  async function start(options = {}) {
    const clientDir = dir();
    mkdirSync(join(clientDir, 'assets'));
    writeFileSync(join(clientDir, 'assets', 'app-abc123.js'), 'console.log(1)');
    writeFileSync(join(clientDir, 'favicon.ico'), 'ico');
    writeFileSync(join(clientDir, 'prince-antil-resume.pdf'), '%PDF-1.4');
    mkdirSync(join(clientDir, '.well-known'));
    writeFileSync(join(clientDir, '.well-known', 'security.txt'), 'Contact: https://site.test/contact');
    writeFileSync(join(clientDir, '.hidden'), 'secret');
    const seen = [];
    const handler = (req, res) => {
      seen.push(req.headers['cf-connecting-ip']);
      res.setHeader('Content-Type', 'text/html');
      res.end('<h1>page</h1>');
    };
    const app = createApp({ clientDir, handler, trustProxy: 1, ...options });
    await new Promise(resolve => {
      server = app.listen(0, '127.0.0.1', resolve);
    });
    return { base: `http://127.0.0.1:${server.address().port}`, seen };
  }

  it('serves fingerprinted assets with an immutable cache and security headers', async () => {
    const { base } = await start();
    const res = await fetch(`${base}/assets/app-abc123.js`);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('strict-transport-security')).toContain('max-age=63072000');
    expect(res.headers.get('x-powered-by')).toBeNull();
  });

  it('serves the résumé as a PDF and other public files with a day cache', async () => {
    const { base } = await start();
    const pdf = await fetch(`${base}/prince-antil-resume.pdf`);
    expect(pdf.headers.get('content-type')).toBe('application/pdf');
    expect((await fetch(`${base}/favicon.ico`)).headers.get('cache-control')).toBe('public, max-age=86400');
  });

  it('renders pages, including the homepage, through the app handler', async () => {
    const { base } = await start();
    const res = await fetch(`${base}/`);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('<h1>page</h1>');
  });

  it('replaces a spoofed CF-Connecting-IP with the address the proxy reported', async () => {
    const { base, seen } = await start();
    await fetch(`${base}/contact`, {
      headers: { 'CF-Connecting-IP': '6.6.6.6', 'X-Forwarded-For': '203.0.113.9' },
    });
    expect(seen.at(-1)).toBe('203.0.113.9');
  });

  it('does not let a client prepend a fake X-Forwarded-For hop', async () => {
    const { base, seen } = await start();
    await fetch(`${base}/contact`, { headers: { 'X-Forwarded-For': '6.6.6.6, 203.0.113.9' } });
    expect(seen.at(-1)).toBe('203.0.113.9');
  });

  // fetch() cannot set Host, so send a raw request.
  const getWithHost = (base, path, host) =>
    new Promise((resolve, reject) => {
      const { hostname, port } = new URL(base);
      httpRequest({ hostname, port, path, headers: { Host: host } }, res => {
        res.resume();
        resolve({ status: res.statusCode, location: res.headers.location });
      })
        .on('error', reject)
        .end();
    });

  it('redirects www to the bare domain permanently, keeping the path and query', async () => {
    const { base, seen } = await start();
    const res = await getWithHost(base, '/insights?topic=ai', 'www.princeantil.com');
    expect(res.status).toBe(301);
    expect(res.location).toBe('https://princeantil.com/insights?topic=ai');
    expect(seen).toHaveLength(0);
    expect((await getWithHost(base, '/', 'princeantil.com')).status).toBe(200);
  });

  it('@regression never redirects to a host taken from the request (X-Forwarded-Host)', async () => {
    const { base } = await start();
    const res = await getWithHost(base, '/work', 'www.evil.example');
    expect(res.status).not.toBe(301);
    expect(res.location).toBeUndefined();
  });

  it('redirects a trailing slash to the slash-free URL, keeping the query', async () => {
    const { base, seen } = await start();
    const res = await getWithHost(base, '/work/?ref=nav', 'princeantil.com');
    expect(res.status).toBe(301);
    expect(res.location).toBe('/work?ref=nav');
    expect(seen).toHaveLength(0);
    expect((await getWithHost(base, '/', 'princeantil.com')).status).toBe(200);
  });

  it('@regression a long run of slashes does not stall the redirect', async () => {
    const { base } = await start();
    const began = performance.now();
    const res = await getWithHost(base, `/a${'/'.repeat(14_000)}a/`, 'princeantil.com');
    expect(res.status).toBe(301);
    expect(performance.now() - began).toBeLessThan(150);
  });

  it('never turns the trailing-slash redirect into an open redirect', async () => {
    const { base } = await start();
    for (const path of ['//evil.example/', '/\\evil.example/']) {
      const res = await getWithHost(base, path, 'princeantil.com');
      expect(res.location ?? '', path).not.toMatch(/^(\/\/|\/\\)/);
    }
  });

  it('serves /.well-known files but no other dotfiles', async () => {
    const { base } = await start();
    const txt = await fetch(`${base}/.well-known/security.txt`);
    expect(txt.status).toBe(200);
    expect(await txt.text()).toContain('Contact:');
    const hidden = await fetch(`${base}/.hidden`);
    expect(await hidden.text()).not.toContain('secret');
  });

  it('answers a health check without rendering a page', async () => {
    const { base, seen } = await start();
    const res = await fetch(`${base}/healthz`);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ ok: true });
    expect(seen).toHaveLength(0);
  });

  const readsBody = (req, res) => {
    let size = 0;
    req.on('data', chunk => (size += chunk.length));
    req.on('end', () => res.end(String(size)));
  };

  // Sends the body in pieces; with no Content-Length, Node uses chunked encoding.
  const post = (base, { bytes, declared }) =>
    new Promise(resolve => {
      const { hostname, port } = new URL(base);
      const headers = declared ? { 'Content-Length': bytes } : {};
      const req = httpRequest({ hostname, port, path: '/api/set-theme', method: 'POST', headers }, res => {
        let body = '';
        res.on('data', chunk => (body += chunk));
        res.on('end', () => resolve({ status: res.statusCode, body }));
      });
      // The server may close the connection while the body is still being sent.
      req.on('error', () => resolve({ status: 'closed', body: '' }));
      for (let left = bytes; left > 0; left -= 8192) req.write(Buffer.alloc(Math.min(left, 8192), 'a'));
      req.end();
    });

  it('@regression passes a normal request body through, with or without a declared length', async () => {
    const { base } = await start({ handler: readsBody });
    for (const declared of [true, false]) {
      expect(await post(base, { bytes: 20_000, declared })).toEqual({ status: 200, body: '20000' });
    }
  });

  it('@regression refuses an oversized request body', async () => {
    const { base } = await start({ handler: readsBody });
    expect((await post(base, { bytes: 70_000, declared: true })).status).toBe(413);
    // Without a length the app has started reading: the connection is cut and nothing more is kept.
    expect([413, 'closed']).toContain((await post(base, { bytes: 5_000_000, declared: false })).status);
  });

  it('missing static files fall through to the app (its 404 page)', async () => {
    const { base, seen } = await start();
    await fetch(`${base}/assets/nope.js`);
    expect(seen).toHaveLength(1);
  });
});

describe('Hostinger entry file', () => {
  // Hostinger's LiteSpeed runner loads the entry with require(), which rejects ES modules
  // that use top-level await. Start server.js that way and wait for it to listen.
  const built = existsSync(join(process.cwd(), 'build', 'server', 'index.js'));

  it.skipIf(!built)('@regression server.js starts when loaded with require()', async () => {
    const child = spawn(process.execPath, ['-e', "require('./server.js')"], {
      cwd: process.cwd(),
      env: { ...process.env, PORT: '0', KV_FILE: join(dir(), 'kv.json') },
    });
    let output = '';
    child.stdout.on('data', chunk => (output += chunk));
    child.stderr.on('data', chunk => (output += chunk));
    const code = await new Promise(resolve => {
      const timer = setTimeout(() => resolve('running'), 4_000);
      child.on('exit', exitCode => {
        clearTimeout(timer);
        resolve(exitCode);
      });
      child.stdout.on('data', () => {
        if (output.includes('listening')) {
          clearTimeout(timer);
          resolve('running');
        }
      });
    });
    child.kill();
    expect(output).not.toContain('ERR_REQUIRE_ASYNC_MODULE');
    expect(code).toBe('running');
    expect(output).toContain('[server] listening');
  }, 10_000);
});
