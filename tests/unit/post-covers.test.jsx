import { existsSync } from 'node:fs';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import seed from '../../wordpress/pa-headless/seed/seed.json';
import { PostCover } from '~/components/post-card';
import { coverFor } from '~/lib/post-covers';
import { seedPostIndex } from '~/lib/seed-adapter';
import { cacheControlFor } from '../../server/app.js';

const pub = path => new URL(`../../public${path}`, import.meta.url);

describe('article covers', () => {
  it.each(seedPostIndex(seed).map(post => [post.slug, post]))('%s shows a bundled 4K photo', (slug, post) => {
    const cover = coverFor(post);
    expect(cover.width).toBe(3840);
    expect(cover.height).toBe(2160);
    for (const url of [cover.url, cover.placeholder, ...cover.srcset.map(item => item.url)]) {
      expect(existsSync(pub(url)), url).toBe(true);
    }
    const html = renderToString(<PostCover post={post} sizes="100vw" />);
    expect(html).toContain('3840w');
    expect(html).not.toContain(post.title);
  });

  it('prefers the featured image set in WordPress', () => {
    const image = { url: 'https://cms.test/own.webp', width: 1600, height: 900 };
    expect(coverFor({ slug: 'hyva-vs-luma-migration-worth-it', image })).toBe(image);
  });

  it('keeps the title artwork for posts with no image at all', () => {
    const post = { slug: 'constructor', title: 'A brand new post', image: null };
    expect(coverFor(post)).toBeNull();
    expect(renderToString(<PostCover post={post} />)).toContain('A brand new post');
  });

  it('caches the covers like the other bundled images', () => {
    expect(cacheControlFor('/covers/hyva-vs-luma-640.webp')).toBe(cacheControlFor('/showcase/nikarch-720.webp'));
  });
});
