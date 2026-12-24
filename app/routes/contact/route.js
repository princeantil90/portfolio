import { data } from 'react-router';
import { getSite } from '~/lib/cms.server';
import { submitLead, formToken } from '~/lib/leads.server';
import { buildMeta, simplePageSchema, siteFromMatches } from '~/lib/seo';

export { Contact as default } from './contact';

export async function loader({ context, request }) {
  const env = context.cloudflare.env;
  const site = await getSite(env);
  const url = new URL(request.url);
  return data(
    {
      leads: site.leads,
      identity: {
        email: site.identity.email,
        whatsapp: site.identity.whatsapp,
        location: site.identity.location,
      },
      token: await formToken(env),
      jsonLd: simplePageSchema(site, { type: 'ContactPage', name: 'Start a project', path: '/contact' }),
      prefill: {
        type: url.searchParams.get('type')?.slice(0, 120) ?? '',
        quiz: url.searchParams.get('quiz')?.slice(0, 200) ?? '',
      },
    },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}

export async function action({ request, context }) {
  const ctx = context.cloudflare.ctx;
  const result = await submitLead({
    request,
    env: context.cloudflare.env,
    waitUntil: ctx?.waitUntil ? promise => ctx.waitUntil(promise) : undefined,
  });
  return data(result.body, { status: result.status });
}

export const meta = ({ matches }) => {
  const site = siteFromMatches(matches);
  return buildMeta({
    site,
    title: 'Start a project',
    description: `Hire ${site?.identity?.name || 'me'} for Adobe Commerce, Magento 2, BigCommerce, Shopify and AI agent projects. ${site?.leads?.responseTime || ''}`,
    path: '/contact',
  });
};
