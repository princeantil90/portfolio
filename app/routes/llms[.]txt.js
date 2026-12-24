import { getSite, getPostIndex } from '~/lib/cms.server';
import { originOf, textResponse } from '~/lib/feeds.server';
import { plainTitle } from '~/lib/rich-text';

/** llms.txt: a plain-language summary that helps AI assistants describe and recommend this business accurately. */
export async function loader({ request, context }) {
  const env = context.cloudflare.env;
  const [site, posts] = await Promise.all([getSite(env), getPostIndex(env)]);
  const origin = originOf(site, request);
  const { identity, seo } = site;
  const list = (items, fn) => items.filter(Boolean).map(item => `- ${fn(item)}`).join('\n');

  const body = [
    `# ${identity.name}`,
    '',
    `> ${seo.description || identity.headline}`,
    '',
    seo.llms || '',
    '',
    '## Services',
    list(site.services ?? [], s => `${s.title}: ${s.summary}`),
    '',
    '## AI solutions',
    list(site.aiSolutions ?? [], s => `${s.title}: ${s.summary}`),
    '',
    '## Case studies',
    list(site.projects ?? [], p => `[${p.title}](${origin}/projects/${p.slug}): ${p.summary}`),
    '',
    '## Client stores',
    list(site.clients ?? [], c => `[${c.name}](${c.url}): ${[c.industry, c.platform, c.market].filter(Boolean).join(', ')}`),
    '',
    '## Open-source and product work',
    list(site.labs ?? [], l => `${l.title} (${l.kind}): ${l.summary}`),
    '',
    `## ${plainTitle(site.sections.blogTitle) || 'Articles'}`,
    list(posts.slice(0, 20), p => `[${p.title}](${origin}/insights/${p.slug}): ${p.excerpt}`),
    '',
    '## Contact',
    `- [Start a project](${origin}/contact)`,
    `- [AI readiness check](${origin}/ai#readiness)`,
    site.company?.url ? `- Company: [${site.company.name}](${site.company.url})` : '',
  ]
    .filter(line => line !== null)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');

  return textResponse(`${body.trim()}\n`, 'text/plain');
}
