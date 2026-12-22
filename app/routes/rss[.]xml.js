import { getPostIndex, getSite } from '~/lib/cms.server';
import { originOf, textResponse, xmlEscape } from '~/lib/feeds.server';
import { plainTitle } from '~/lib/rich-text';

export async function loader({ request, context }) {
  const env = context.cloudflare.env;
  const [site, posts] = await Promise.all([getSite(env), getPostIndex(env)]);
  const origin = originOf(site, request);
  const title = `${plainTitle(site.sections.blogTitle) || 'Insights'} · ${site.identity.name}`;

  const items = posts
    .slice(0, 30)
    .map(
      post => `    <item>
      <title>${xmlEscape(post.title)}</title>
      <link>${xmlEscape(`${origin}/insights/${post.slug}`)}</link>
      <guid isPermaLink="true">${xmlEscape(`${origin}/insights/${post.slug}`)}</guid>
      ${post.date ? `<pubDate>${new Date(post.date).toUTCString()}</pubDate>` : ''}
      <description>${xmlEscape(post.excerpt)}</description>
${(post.categories ?? []).map(cat => `      <category>${xmlEscape(cat.name)}</category>`).join('\n')}
    </item>`
    )
    .join('\n');

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xmlEscape(title)}</title>
    <link>${xmlEscape(`${origin}/insights`)}</link>
    <atom:link href="${xmlEscape(`${origin}/rss.xml`)}" rel="self" type="application/rss+xml" />
    <description>${xmlEscape(site.sections.blogIntro || site.seo.description)}</description>
    <language>en</language>
${items}
  </channel>
</rss>`;
  return textResponse(body, 'application/rss+xml');
}
