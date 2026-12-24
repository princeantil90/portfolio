import { isbot } from 'isbot';
import { renderToReadableStream } from 'react-dom/server';
import { ServerRouter } from 'react-router';
import { NonceContext } from '~/lib/nonce';
import { securityHeaders } from '~/lib/headers.server';

// server.js retries queued leads on a timer through the built bundle.
export { flushPendingLeads } from '~/lib/leads.server';

const STREAM_TIMEOUT = 5_000;
export const streamTimeout = STREAM_TIMEOUT;

export default async function handleRequest(
  request,
  responseStatusCode,
  responseHeaders,
  routerContext,
  loadContext
) {
  const nonce = crypto.randomUUID().replace(/-/g, '');
  const env = loadContext?.cloudflare?.env ?? {};
  let didError = false;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), STREAM_TIMEOUT + 1_000);

  const body = await renderToReadableStream(
    <NonceContext.Provider value={nonce}>
      <ServerRouter context={routerContext} url={request.url} nonce={nonce} />
    </NonceContext.Provider>,
    {
      nonce,
      signal: controller.signal,
      onError(error) {
        didError = true;
        if (!controller.signal.aborted) console.error(error);
      },
    }
  );
  body.allReady.finally(() => clearTimeout(timer));

  // Crawlers and no-JS clients get the fully rendered document in one go.
  if (isbot(request.headers.get('user-agent') || '') || routerContext.isSpaMode) {
    await body.allReady;
  }

  responseHeaders.set('Content-Type', 'text/html; charset=utf-8');
  for (const [name, value] of Object.entries(securityHeaders({ env, nonce, request }))) {
    responseHeaders.set(name, value);
  }

  return new Response(body, {
    headers: responseHeaders,
    status: didError ? 500 : responseStatusCode,
  });
}

export function handleError(error, { request }) {
  if (request.signal.aborted) return;
  console.error('[ssr]', error);
}
