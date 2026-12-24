import { data } from 'react-router';
import { getSite } from '~/lib/cms.server';

import { DedicatedPage, pageData, pageMeta } from '~/routes/home/dedicated-page';
import { AiSolutions, FinalCta } from '~/routes/home/sections';
import { AiReadiness } from './quiz';

export async function loader({ context }) {
  const site = await getSite(context.cloudflare.env);
  return data(pageData(site, 'ai', '/ai'));
}

export const meta = pageMeta;

export function headers() {
  return { 'Cache-Control': 'private, no-cache' };
}

export default function Page() {
  return <DedicatedPage items={[[AiSolutions], [AiReadiness], [FinalCta]]} />;
}
