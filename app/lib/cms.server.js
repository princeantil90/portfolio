/**
 * Content layer.
 *
 * WordPress is never on the request path for visitors. When content changes, WordPress sends a
 * signed webhook to /api/revalidate, the edge pulls every published item from the CMS once and
 * stores it in Workers KV. Page requests read only from KV (replicated to Cloudflare's edge),
 * which keeps responses fast and means the CMS can sit behind a firewall, unreachable from the internet.
 *
 * Fallback order for reads: in-isolate memory → KV → on-demand sync (first deploy only) → seed file.
 */
import seed from '../../wordpress/pa-headless/seed/seed.json';
import {
  seedPage,
  seedPost,
  seedPostIndex,
  seedProject,
  seedSitemap,
  seedToSite,
} from './seed-adapter';

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PREFIX = 'cms:';
const KV_READ_TTL = 60; // seconds KV values may be cached at the edge
const MEMORY_TTL = 5_000; // ms, de-duplicates reads within a request burst
const FETCH_TIMEOUT = 8_000;
const SYNC_CONCURRENCY = 6;

const memory = new Map();

export const keys = {
  site: `${PREFIX}site`,
  sitemap: `${PREFIX}sitemap`,
  syncedAt: `${PREFIX}synced-at`,
  lock: `${PREFIX}sync-lock`,
  project: slug => `${PREFIX}project:${slug}`,
  post: slug => `${PREFIX}post:${slug}`,
  page: slug => `${PREFIX}page:${slug}`,
  postIndex: `${PREFIX}post-index`,
};

export const POSTS_PER_PAGE = 12;

function cmsConfigured(env) {
  return Boolean(env?.CMS_URL && env?.CONTENT);
}

export function clearMemory() {
  memory.clear();
}

async function kvGet(env, key) {
  const hit = memory.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;
  if (!env?.CONTENT) return undefined;
  const value = await env.CONTENT.get(key, { type: 'json', cacheTtl: KV_READ_TTL });
  memory.set(key, { value, expires: Date.now() + MEMORY_TTL });
  return value;
}

/**
 * Fetch JSON from the WordPress pa/v1 API. Throws on network errors, timeouts and 5xx.
 * Returns null for 404s.
 */
export async function wpFetch(env, path, fetchImpl = fetch) {
  const base = String(env.CMS_URL).replace(/\/+$/, '');
  const headers = { Accept: 'application/json', 'User-Agent': 'pa-edge/1.0' };
  if (env.CMS_READ_TOKEN) headers.Authorization = `Bearer ${env.CMS_READ_TOKEN}`;

  const response = await fetchImpl(`${base}/wp-json/pa/v1${path}`, {
    headers,
    signal: AbortSignal.timeout(FETCH_TIMEOUT),
    redirect: 'error',
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`CMS ${path} responded ${response.status}`);
  const type = response.headers.get('content-type') || '';
  if (!type.includes('application/json')) throw new Error(`CMS ${path} returned ${type}`);
  return response.json();
}

async function mapLimit(items, limit, fn) {
  const results = [];
  let index = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = index++;
      results[current] = await fn(items[current]);
    }
  });
  await Promise.all(workers);
  return results;
}

/**
 * Pull everything published from WordPress into KV, then delete keys for removed content.
 * Writes only after every fetch has succeeded, so a CMS outage can never wipe the live site.
 */
export async function syncAll(env, fetchImpl = fetch) {
  if (!cmsConfigured(env)) throw new Error('CMS_URL and CONTENT KV binding are required');
  const get = path => wpFetch(env, path, fetchImpl);

  const [site, sitemap] = await Promise.all([get('/site'), get('/sitemap')]);
  if (!site || !sitemap) throw new Error('CMS returned no site data');

  const entries = [
    [keys.site, site],
    [keys.sitemap, sitemap],
  ];

  const safe = list => (list ?? []).map(item => item.slug).filter(slug => SLUG_PATTERN.test(slug));

  const projects = await mapLimit(safe(sitemap.projects), SYNC_CONCURRENCY, async slug => [
    keys.project(slug),
    await get(`/projects/${slug}`),
  ]);
  const posts = await mapLimit(safe(sitemap.posts), SYNC_CONCURRENCY, async slug => [
    keys.post(slug),
    await get(`/posts/${slug}`),
  ]);
  const pages = await mapLimit(safe(sitemap.pages), SYNC_CONCURRENCY, async slug => [
    keys.page(slug),
    await get(`/pages/${slug}`),
  ]);

  const postIndex = await get('/posts-index');
  if (!Array.isArray(postIndex)) throw new Error('CMS returned no post index');
  entries.push([keys.postIndex, postIndex]);

  entries.push(...projects, ...posts, ...pages);
  const live = new Set();

  for (const [key, value] of entries) {
    if (value == null) continue;
    live.add(key);
    await env.CONTENT.put(key, JSON.stringify(value));
  }

  // Remove content that was unpublished or deleted in WordPress.
  let cursor;
  do {
    const listing = await env.CONTENT.list({ prefix: PREFIX, cursor });
    for (const { name } of listing.keys) {
      const managed = /^cms:(project|post|page|posts):/.test(name);
      if (managed && !live.has(name)) await env.CONTENT.delete(name);
    }
    cursor = listing.list_complete ? undefined : listing.cursor;
  } while (cursor);

  await env.CONTENT.put(keys.syncedAt, new Date().toISOString());
  clearMemory();
  return { items: live.size };
}

/**
 * First-deploy safety net: if KV is empty, sync once (guarded by a short lock).
 */
async function ensureSynced(env) {
  if (!cmsConfigured(env)) return false;
  if (await env.CONTENT.get(keys.lock)) return false;
  await env.CONTENT.put(keys.lock, '1', { expirationTtl: 60 });
  try {
    await syncAll(env);
    return true;
  } catch (error) {
    console.error('[cms] on-demand sync failed', error);
    return false;
  }
}

function seedAllowed(env) {
  // Production can opt out of the seed so an unconfigured deploy fails loudly instead.
  return env?.CMS_ALLOW_SEED !== 'false';
}

/**
 * IDs that can also come from server settings, for sites running without WordPress.
 * WordPress values win; an env value is used only when it has the expected shape.
 */
const ENV_IDS = [
  ['tracking', 'ga4', 'GA4_ID', /^G-[A-Z0-9]{4,20}$/],
  ['tracking', 'gtm', 'GTM_ID', /^GTM-[A-Z0-9]{4,12}$/],
  ['seo', 'googleVerification', 'GOOGLE_SITE_VERIFICATION', /^[\w-]{10,100}$/],
  ['seo', 'bingVerification', 'BING_SITE_VERIFICATION', /^[A-F0-9]{16,64}$/i],
  ['seo', 'metaVerification', 'META_DOMAIN_VERIFICATION', /^[a-z0-9]{20,40}$/],
  ['tracking', 'clarity', 'CLARITY_ID', /^[a-z0-9]{6,16}$/],
  ['tracking', 'linkedin', 'LINKEDIN_PARTNER_ID', /^\d{4,12}$/],
  ['tracking', 'linkedinConversion', 'LINKEDIN_CONVERSION_ID', /^\d{4,12}$/],
  ['tracking', 'metaPixel', 'META_PIXEL_ID', /^\d{6,20}$/],
];

function withEnvIds(site, env) {
  let out = site;
  for (const [group, key, name, shape] of ENV_IDS) {
    const value = String(env?.[name] ?? '').trim();
    if (out[group]?.[key] || !shape.test(value)) continue;
    out = { ...out, [group]: { ...out[group], [key]: value } };
  }
  return out;
}

export async function getSite(env) {
  let site = await kvGet(env, keys.site);
  if (!site && (await ensureSynced(env))) {
    site = await kvGet(env, keys.site);
  }
  if (site) return withEnvIds(site, env);
  if (seedAllowed(env)) return withEnvIds(seedToSite(seed), env);
  throw new Response('Content unavailable', { status: 503 });
}

export async function getProject(env, slug) {
  if (!SLUG_PATTERN.test(slug)) return null;
  const project = await kvGet(env, keys.project(slug));
  if (project) return project;
  const synced = await kvGet(env, keys.syncedAt);
  return !synced && seedAllowed(env) ? seedProject(seed, slug) : null;
}

export async function getPost(env, slug) {
  if (!SLUG_PATTERN.test(slug)) return null;
  const post = await kvGet(env, keys.post(slug));
  if (post) return post;
  const synced = await kvGet(env, keys.syncedAt);
  return !synced && seedAllowed(env) ? seedPost(seed, slug) : null;
}

export async function getPage(env, slug) {
  if (!SLUG_PATTERN.test(slug)) return null;
  const page = await kvGet(env, keys.page(slug));
  if (page) return page;
  const synced = await kvGet(env, keys.syncedAt);
  return !synced && seedAllowed(env) ? seedPage(seed, slug) : null;
}

/** Every published post summary, newest first. */
export async function getPostIndex(env) {
  const index = await kvGet(env, keys.postIndex);
  if (Array.isArray(index)) return index;
  const synced = await kvGet(env, keys.syncedAt);
  return !synced && seedAllowed(env) ? seedPostIndex(seed) : [];
}

/**
 * One page of the blog, optionally filtered to a category, plus the category list for the filter bar.
 */
export async function getPosts(env, { page = 1, category = '' } = {}) {
  const all = await getPostIndex(env);
  const counts = new Map();
  for (const post of all) {
    for (const cat of post.categories ?? []) {
      const entry = counts.get(cat.slug) ?? { ...cat, count: 0 };
      entry.count++;
      counts.set(cat.slug, entry);
    }
  }
  const categories = [...counts.values()].sort((a, b) => b.count - a.count);
  const activeCategory = SLUG_PATTERN.test(category) && counts.has(category) ? category : '';
  const filtered = activeCategory
    ? all.filter(post => post.categories?.some(cat => cat.slug === activeCategory))
    : all;
  const totalPages = Math.max(1, Math.ceil(filtered.length / POSTS_PER_PAGE));
  const safePage = Number.isInteger(page) && page >= 1 && page <= totalPages ? page : 1;
  return {
    posts: filtered.slice((safePage - 1) * POSTS_PER_PAGE, safePage * POSTS_PER_PAGE),
    page: safePage,
    totalPages,
    total: filtered.length,
    allTotal: all.length,
    categories,
    category: activeCategory ? counts.get(activeCategory) : null,
    pageOutOfRange: page !== safePage,
  };
}

export async function getSitemap(env) {
  const sitemap = await kvGet(env, keys.sitemap);
  if (sitemap) return sitemap;
  return seedAllowed(env) ? seedSitemap(seed) : { projects: [], posts: [], pages: [] };
}
