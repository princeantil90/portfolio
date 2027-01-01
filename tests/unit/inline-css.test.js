import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { inlineStylesheets, readStylesheets, withInlineCss } from '../../server/inline-css.js';

const styles = new Map([
  ['/assets/a-1.css', '.a{color:red;content:"$&"}'],
  ['/assets/b-2.css', '.b{content:"é"}'],
]);
const link = href => `<link nonce="n" rel="stylesheet" href="${href}"/>`;

/** A server build whose page arrives in the given chunks. */
const buildOf = (chunks, type = 'text/html; charset=utf-8', status = 200) => ({
  routes: { root: {} },
  entry: {
    module: {
      streamTimeout: 5000,
      default: async () =>
        new Response(
          new ReadableStream({
            start(controller) {
              for (const chunk of chunks) controller.enqueue(chunk);
              controller.close();
            },
          }),
          { status, headers: { 'Content-Type': type, 'X-Kept': 'yes' } }
        ),
    },
  },
});
const bytes = text => new TextEncoder().encode(text);
const render = build => withInlineCss(build, styles).entry.module.default();

describe('inlineStylesheets', () => {
  it('puts each stylesheet before its own, now disabled, link and keeps the order', () => {
    const out = inlineStylesheets(link('/assets/a-1.css') + link('/assets/b-2.css'), styles);
    expect(out).toBe(
      '<style>.a{color:red;content:"$&"}</style><link disabled="" nonce="n" rel="stylesheet" href="/assets/a-1.css"/>' +
        '<style>.b{content:"é"}</style><link disabled="" nonce="n" rel="stylesheet" href="/assets/b-2.css"/>'
    );
  });

  it('leaves unknown stylesheets and other links alone', () => {
    const head = `${link('/assets/gone.css')}<link rel="icon" href="/favicon.svg"/><link rel="preload" href="/assets/a-1.css"/>`;
    expect(inlineStylesheets(head, styles)).toBe(head);
  });
});

describe('withInlineCss', () => {
  it('works when the head, a link and a character are split across chunks', async () => {
    const page = `<html><head><title>é</title>${link('/assets/b-2.css')}</head><body>é${link('/assets/a-1.css')}</body></html>`;
    const all = bytes(page);
    for (const size of [1, 7, 50, all.length]) {
      const chunks = [];
      for (let i = 0; i < all.length; i += size) chunks.push(all.slice(i, i + size));
      const html = await (await render(buildOf(chunks))).text();
      expect(html).toContain('<style>.b{content:"é"}</style><link disabled=""');
      expect(html).toContain(`<title>é</title>`);
      // Only the head is rewritten.
      expect(html.endsWith(`<body>é${link('/assets/a-1.css')}</body></html>`)).toBe(true);
    }
  });

  it('keeps the status and headers, and the rest of the build', async () => {
    const build = buildOf([bytes('<head></head>')], undefined, 404);
    const response = await render(build);
    expect(response.status).toBe(404);
    expect(response.headers.get('X-Kept')).toBe('yes');
    const wrapped = withInlineCss(build, styles);
    expect(wrapped.routes).toBe(build.routes);
    expect(wrapped.entry.module.streamTimeout).toBe(5000);
  });

  it('passes through a page without a head and anything that is not a page', async () => {
    expect(await (await render(buildOf([bytes('no head é')]))).text()).toBe('no head é');
    const xml = `<head>${link('/assets/a-1.css')}</head>`;
    expect(await (await render(buildOf([bytes(xml)], 'application/xml'))).text()).toBe(xml);
  });
});

describe('readStylesheets', () => {
  let dir;
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('reads the built css, except a file that would break out of its <style>', () => {
    dir = mkdtempSync(join(tmpdir(), 'css-'));
    mkdirSync(join(dir, 'assets'));
    writeFileSync(join(dir, 'assets', 'a.css'), '.a{}');
    writeFileSync(join(dir, 'assets', 'bad.css'), '.b{content:"</STYLE>"}');
    writeFileSync(join(dir, 'assets', 'c.js'), 'x');
    expect([...readStylesheets(dir)]).toEqual([['/assets/a.css', '.a{}']]);
  });
});
