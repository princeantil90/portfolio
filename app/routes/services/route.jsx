import { data } from 'react-router';
import { getSite } from '~/lib/cms.server';
import { serviceSchema } from '~/lib/seo';
import { DedicatedPage, pageData, pageMeta } from '~/routes/home/dedicated-page';
import { FinalCta, Process, Promises, Services } from '~/routes/home/sections';

export async function loader({ context }) {
  const site = await getSite(context.cloudflare.env);
  return data(pageData(site, 'services', '/services', [serviceSchema(site)]));
}

export const meta = pageMeta;

export function headers() {
  return { 'Cache-Control': 'private, no-cache' };
}

export default function Page() {
  return <DedicatedPage items={[[Services], [Process], [Promises], [FinalCta]]} />;
}
