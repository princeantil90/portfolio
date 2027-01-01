import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Sends a page's stylesheets inside the page.
 *
 * The homepage links 11 small stylesheets, and the browser draws nothing until the last one is in.
 * Far from the server, with nothing cached at the CDN, that kept the screen white for over a second
 * after the page itself had arrived.
 */

const STYLESHEET = /<link\b[^>]*\brel="stylesheet"[^>]*>/g;
const HEAD_END = '</head>';

/** Every built stylesheet by its public path. Hashed names, so reading them once is enough. */
export function readStylesheets(clientDir) {
  const styles = new Map();
  for (const file of readdirSync(join(clientDir, 'assets'))) {
    if (!file.endsWith('.css')) continue;
    const css = readFileSync(join(clientDir, 'assets', file), 'utf8');
    // Text that would close the <style> early cannot be inlined; that file stays a link.
    if (!/<\/style/i.test(css)) styles.set(`/assets/${file}`, css);
  }
  return styles;
}

/**
 * Puts each stylesheet in front of its own link, so the cascade keeps its order. The link stays,
 * because React expects to find it when it takes over the page, but disabled, so it isn't fetched.
 */
export function inlineStylesheets(head, styles) {
  return head.replace(STYLESHEET, link => {
    const css = styles.get(/\bhref="([^"]+)"/.exec(link)?.[1]);
    return css === undefined ? link : `<style>${css}</style>${link.replace('<link', '<link disabled=""')}`;
  });
}

/**
 * Holds the stream back only until the head is complete; the rest passes straight through. Works on
 * bytes, because a chunk can end in the middle of a character.
 */
function inlineStream(styles) {
  let held = Buffer.alloc(0);
  let done = false;

  return new TransformStream({
    transform(chunk, controller) {
      if (done) return controller.enqueue(chunk);
      held = Buffer.concat([held, chunk]);
      const end = held.indexOf(HEAD_END);
      if (end === -1) return;
      done = true;
      controller.enqueue(Buffer.from(inlineStylesheets(held.toString('utf8', 0, end), styles)));
      controller.enqueue(held.subarray(end));
    },
    flush(controller) {
      if (!done && held.length) controller.enqueue(held);
    },
  });
}

/** The same server build, with its pages' stylesheets inlined. */
export function withInlineCss(build, styles) {
  const render = build.entry.module.default;
  const handleRequest = async (...args) => {
    const response = await render(...args);
    if (!response.body || !response.headers.get('Content-Type')?.startsWith('text/html')) return response;
    return new Response(response.body.pipeThrough(inlineStream(styles)), {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  };
  return { ...build, entry: { ...build.entry, module: { ...build.entry.module, default: handleRequest } } };
}
