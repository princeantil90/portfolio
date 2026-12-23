import { data } from 'react-router';
import { getSite } from '~/lib/cms.server';

import { DedicatedPage, pageData, pageMeta } from '~/routes/home/dedicated-page';
import { ClientShowcase, FinalCta, Work } from '~/routes/home/sections';

export async function loader({ context }) {
  const site = await getSite(context.cloudflare.env);
  return data(pageData(site, 'work', '/work'));
}

export const meta = pageMeta;

export function headers() {
  return { 'Cache-Control': 'private, no-cache' };
}

export default function Page() {
  return <DedicatedPage items={[[Work, { filters: true }], [ClientShowcase], [FinalCta]]} />;
}
