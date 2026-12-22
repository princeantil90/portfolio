import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearMemory, getPost, getPosts, getProject, keys, POSTS_PER_PAGE, syncAll } from '~/lib/cms.server';
import { memoryKV } from './helpers';

const post = (slug, cat = 'ai', date = '2026-01-01') => ({
  slug,
  title: slug,
  excerpt: '',
  date,
  categories: [{ name: cat.toUpperCase(), slug: cat }],
});

function fakeCms(routes) {
  return vi.fn(async url => {
    const path = new URL(url).pathname.replace('/wp-json/pa/v1', '') + new URL(url).search;
    if (!(path in routes)) return new Response('missing', { status: 404 });
    const value = routes[path];
    if (value instanceof Response) return value;
    return new Response(JSON.stringify(value), { headers: { 'content-type': 'application/json' } });
  });
}

const routes = {
  '/site': { identity: { name: 'X' } },
  '/sitemap': { projects: [{ slug: 'p1' }, { slug: '../etc/passwd' }], posts: [{ slug: 'a1' }], pages: [{ slug: 'privacy' }] },
  '/projects/p1': { slug: 'p1' },
  '/posts/a1': { slug: 'a1' },
  '/pages/privacy': { slug: 'privacy' },
  '/posts-index': [post('a1')],
};

beforeEach(() => clearMemory());

describe('syncAll', () => {
  it('copies published content into KV and skips unsafe slugs', async () => {
    const env = { CMS_URL: 'https://cms.test', CONTENT: memoryKV() };
    const fetchImpl = fakeCms(routes);
    await syncAll(env, fetchImpl);
    const stored = [...env.CONTENT.store.keys()];
    expect(stored).toEqual(expect.arrayContaining([keys.site, keys.project('p1'), keys.post('a1'), keys.page('privacy'), keys.postIndex]));
    expect(fetchImpl.mock.calls.map(c => c[0]).join()).not.toContain('passwd');
  });

  it('removes content that was deleted in WordPress', async () => {
    const env = { CMS_URL: 'https://cms.test', CONTENT: memoryKV({ [keys.project('old')]: '{}' }) };
    await syncAll(env, fakeCms(routes));
    expect(env.CONTENT.store.has(keys.project('old'))).toBe(false);
  });

  it('never wipes the live site when WordPress fails mid-sync', async () => {
    const env = { CMS_URL: 'https://cms.test', CONTENT: memoryKV({ [keys.site]: '"live"', [keys.project('p1')]: '"live"' }) };
    const broken = fakeCms({ ...routes, '/posts/a1': new Response('boom', { status: 500 }) });
    await expect(syncAll(env, broken)).rejects.toThrow();
    expect(env.CONTENT.store.get(keys.site)).toBe('"live"');
    expect(env.CONTENT.store.get(keys.project('p1'))).toBe('"live"');
  });

  it('rejects non-JSON responses (e.g. a login or WAF page)', async () => {
    const env = { CMS_URL: 'https://cms.test', CONTENT: memoryKV() };
    const html = fakeCms({ ...routes, '/site': new Response('<html>', { headers: { 'content-type': 'text/html' } }) });
    await expect(syncAll(env, html)).rejects.toThrow(/text\/html/);
  });
});

describe('reads', () => {
  it('rejects path-traversal and odd slugs before touching storage', async () => {
    const env = { CONTENT: memoryKV() };
    for (const slug of ['../x', 'A', 'a/b', 'a--', '%2e%2e']) {
      expect(await getProject(env, slug)).toBeNull();
      expect(await getPost(env, slug)).toBeNull();
    }
  });

  it('paginates and filters the blog by category', async () => {
    const index = [
      ...Array.from({ length: 14 }, (_, i) => post(`ai-${i}`, 'ai')),
      ...Array.from({ length: 3 }, (_, i) => post(`seo-${i}`, 'seo')),
    ];
    const env = { CONTENT: memoryKV({ [keys.postIndex]: JSON.stringify(index), [keys.syncedAt]: '"x"' }) };
    const page1 = await getPosts(env, { page: 1 });
    expect(page1.posts).toHaveLength(POSTS_PER_PAGE);
    expect(page1.totalPages).toBe(2);
    expect(page1.categories[0]).toMatchObject({ slug: 'ai', count: 14 });

    const seo = await getPosts(env, { category: 'seo' });
    expect(seo.posts.map(p => p.slug)).toEqual(['seo-0', 'seo-1', 'seo-2']);

    const bad = await getPosts(env, { page: 99, category: '<script>' });
    expect(bad.page).toBe(1);
    expect(bad.pageOutOfRange).toBe(true);
    expect(bad.category).toBeNull();
  });
});

describe('tracking and verification IDs from server settings', () => {
  beforeEach(() => clearMemory());

  it('fills empty IDs from environment variables when WordPress has none', async () => {
    const { getSite } = await import('~/lib/cms.server');
    const site = await getSite({
      CMS_ALLOW_SEED: 'true',
      GA4_ID: 'G-ABC123XYZ',
      GTM_ID: 'GTM-K7Q2P9',
      GOOGLE_SITE_VERIFICATION: 'abc_DEF-123',
      BING_SITE_VERIFICATION: '0123456789ABCDEF',
    });
    expect(site.tracking.ga4).toBe('G-ABC123XYZ');
    expect(site.tracking.gtm).toBe('GTM-K7Q2P9');
    expect(site.seo.googleVerification).toBe('abc_DEF-123');
    expect(site.seo.bingVerification).toBe('0123456789ABCDEF');
  });

  it('ignores malformed IDs rather than injecting them into the page', async () => {
    const { getSite } = await import('~/lib/cms.server');
    const site = await getSite({ CMS_ALLOW_SEED: 'true', GA4_ID: 'G-1"><script>', GTM_ID: 'nope' });
    expect(site.tracking.ga4).toBe('');
    expect(site.tracking.gtm).toBe('');
  });
});

describe('social pixel IDs', () => {
  beforeEach(() => clearMemory());

  it('reads pixel IDs and Meta domain verification from environment variables', async () => {
    const { getSite } = await import('~/lib/cms.server');
    const site = await getSite({
      CMS_ALLOW_SEED: 'true',
      LINKEDIN_PARTNER_ID: '1234567',
      LINKEDIN_CONVERSION_ID: '7654321',
      META_PIXEL_ID: '123456789012345',
      CLARITY_ID: 'abcde12345',
      META_DOMAIN_VERIFICATION: 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5',
    });
    expect(site.tracking).toMatchObject({
      linkedin: '1234567',
      linkedinConversion: '7654321',
      metaPixel: '123456789012345',
      clarity: 'abcde12345',
    });
    expect(site.seo.metaVerification).toBe('a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5');
  });

  it('uses the IDs saved in WordPress settings when present', async () => {
    const { seedToSite } = await import('~/lib/seed-adapter');
    const { default: seed } = await import('../../wordpress/pa-headless/seed/seed.json');
    const site = seedToSite({
      ...seed,
      settings: { ...seed.settings, ga4_id: 'G-FROMWP123', meta_pixel_id: '999999999999999', linkedin_partner_id: '111' },
    });
    expect(site.tracking).toMatchObject({ ga4: 'G-FROMWP123', metaPixel: '999999999999999', linkedin: '111' });
  });
});
