import { getSite } from '~/lib/cms.server';
import { originOf, textResponse } from '~/lib/feeds.server';

export async function loader({ request, context }) {
  const site = await getSite(context.cloudflare.env);
  const origin = originOf(site, request);
  const host = new URL(request.url).hostname;
  // Preview deployments (*.pages.dev) must never be indexed alongside the real domain.
  const preview = host.endsWith('.pages.dev') || host === 'localhost' || host === '127.0.0.1';
  const body = preview
    ? 'User-agent: *\nDisallow: /\n'
    : `# Search engines and AI assistants are welcome to read and cite this site.
User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${origin}/sitemap.xml
`;
  return textResponse(body, 'text/plain');
}
