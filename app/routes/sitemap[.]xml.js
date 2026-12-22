import { getSitemap, getSite } from '~/lib/cms.server';
import { originOf, textResponse, xmlEscape } from '~/lib/feeds.server';

export async function loader({ request, context }) {
  const env = context.cloudflare.env;
  const [site, sitemap] = await Promise.all([getSite(env), getSitemap(env)]);
  const origin = originOf(site, request);
  const latest = list => list.map(item => item.modified).filter(Boolean).sort().pop();

  // Dedicated pages own these paths; a CMS page with the same slug is never served, so never listed.
  const dedicated = ['/services', '/ai', '/work', '/labs', '/about', '/certifications', '/contact', '/insights'];

  const urls = [
    { loc: '/', lastmod: site.generatedAt, priority: '1.0' },
    ...dedicated.slice(0, 5).map(loc => ({ loc, priority: '0.9' })),
    { loc: '/certifications', priority: '0.7' },
    { loc: '/contact', priority: '0.9' },
    { loc: '/ai-readiness', priority: '0.8' },
    { loc: '/insights', lastmod: latest(sitemap.posts ?? []), priority: '0.8' },
    ...(sitemap.projects ?? []).map(p => ({ loc: `/projects/${p.slug}`, lastmod: p.modified, priority: '0.8' })),
    ...(sitemap.posts ?? []).map(p => ({ loc: `/insights/${p.slug}`, lastmod: p.modified, priority: '0.7' })),
    ...(sitemap.pages ?? [])
      .filter(p => !dedicated.includes(`/${p.slug}`))
      .map(p => ({ loc: `/${p.slug}`, lastmod: p.modified, priority: '0.3' })),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    url =>
      `  <url><loc>${xmlEscape(origin + url.loc)}</loc>${url.lastmod ? `<lastmod>${xmlEscape(String(url.lastmod).slice(0, 10))}</lastmod>` : ''}<priority>${url.priority}</priority></url>`
  )
  .join('\n')}
</urlset>`;
  return textResponse(body, 'application/xml');
}
