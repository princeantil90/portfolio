// Production server for Node hosts such as Hostinger. Build first with `npm run build`.
// Hostinger's LiteSpeed runner loads this file with require(), so it must not use
// top-level await (require() rejects such modules with ERR_REQUIRE_ASYNC_MODULE).
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequestHandler } from '@react-router/express';
import { createApp, leadDeliveryWarning, makeLoadContext, missingSettings, nodeEnv, startLeadRetry } from './server/app.js';
import { withInlineCss, readStylesheets } from './server/inline-css.js';
import { createFileKV } from './server/kv-store.js';
import * as build from './build/server/index.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const clientDir = join(root, 'build', 'client');
const env = nodeEnv(process.env);

// Kept outside the app folder so a redeploy (which replaces that folder) keeps the content
// cache and any leads queued while WordPress was unreachable.
const kv = createFileKV({ file: env.KV_FILE || join(homedir(), '.pa-portfolio', 'kv.json') });

function trustProxySetting(value) {
  if (value === undefined || value === '') return 1;
  if (/^\d+$/.test(value)) return Number(value);
  if (value === 'true' || value === 'false') return value === 'true';
  return value;
}

const app = createApp({
  clientDir,
  trustProxy: trustProxySetting(env.TRUST_PROXY),
  handler: createRequestHandler({
    build: withInlineCss(build, readStylesheets(clientDir)),
    mode: 'production',
    getLoadContext: () => makeLoadContext({ env, kv }),
  }),
});

const port = Number(env.PORT) || 3000;
const server = app.listen(port, () => {
  console.log(`[server] listening on ${port}`);
  const missing = missingSettings(env);
  if (missing.length) console.warn(`[server] settings not set: ${missing.join(', ')}`);
  const leads = leadDeliveryWarning(env);
  if (leads) console.warn(`[server] ${leads}`);
});

startLeadRetry(() => build.entry.module.flushPendingLeads({ ...env, CONTENT: kv }));

async function shutdown(signal) {
  console.log(`[server] ${signal}, saving state`);
  try {
    await kv.flush();
  } catch (error) {
    console.error('[server] could not save state', error);
  }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
