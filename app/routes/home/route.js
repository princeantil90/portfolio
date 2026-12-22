import { data } from 'react-router';
import { getSite } from '~/lib/cms.server';
import {
  buildMeta,
  companySchema,
  graph,
  personSchema,
  serviceSchema,
  websiteSchema,
} from '~/lib/seo';

export { Home as default } from './home';

export async function loader({ context }) {
  const site = await getSite(context.cloudflare.env);
  const jsonLd = graph(
    websiteSchema(site),
    personSchema(site),
    companySchema(site),
    serviceSchema(site)
  );
  return data({ site, jsonLd });
}

export const meta = ({ data: loaderData }) =>
  buildMeta({ site: loaderData?.site, path: '/', image: loaderData?.site?.seo?.ogImage });

export function headers() {
  return { 'Cache-Control': 'private, no-cache' };
}
