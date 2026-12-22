import { data } from 'react-router';
import { getSite } from '~/lib/cms.server';
import { personSchema } from '~/lib/seo';
import { DedicatedPage, pageData, pageMeta } from '~/routes/home/dedicated-page';
import { Certifications, FinalCta } from '~/routes/home/sections';

export async function loader({ context }) {
  const site = await getSite(context.cloudflare.env);
  return data(pageData(site, 'certifications', '/certifications', [personSchema(site)]));
}

export const meta = pageMeta;

export function headers() {
  return { 'Cache-Control': 'private, no-cache' };
}

export default function Page() {
  return <DedicatedPage items={[[Certifications], [FinalCta]]} />;
}
