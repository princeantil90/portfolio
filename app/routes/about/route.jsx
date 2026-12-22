import { data } from 'react-router';
import { getSite } from '~/lib/cms.server';
import { companySchema, faqSchema, personSchema } from '~/lib/seo';
import { DedicatedPage, pageData, pageMeta } from '~/routes/home/dedicated-page';
import { About, Company, Faq, FinalCta, Testimonials } from '~/routes/home/sections';

export async function loader({ context }) {
  const site = await getSite(context.cloudflare.env);
  return data(pageData(site, 'about', '/about', [personSchema(site), companySchema(site), faqSchema(site.faqs)]));
}

export const meta = pageMeta;

export function headers() {
  return { 'Cache-Control': 'private, no-cache' };
}

export default function Page() {
  return <DedicatedPage items={[[About], [Company], [Testimonials], [Faq], [FinalCta]]} />;
}
