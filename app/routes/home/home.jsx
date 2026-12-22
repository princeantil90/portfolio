import { useLoaderData } from 'react-router';
import { Footer } from '~/components/footer';
import { serializeJsonLd } from '~/lib/seo';
import { Hero, Ticker } from './hero';
import {
  About,
  AiSolutions,
  ClientShowcase,
  FinalCta,
  Labs,
  LinkedInPosts,
  Process,
  SectionStack,
  Services,
  Work,
} from './sections';

export function Home() {
  const { site, jsonLd } = useLoaderData();
  const more = (href, page) => ({ href, label: site.pages[page].moreLabel });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <Hero id="intro" site={site} />
      <Ticker />
      {/* The 18 December order, as short teasers: each links to its detail page. */}
      <SectionStack
        site={site}
        items={[
          [Services, { limit: 3, more: more('/services', 'services') }],
          [AiSolutions, { limit: 2, more: more('/ai', 'ai') }],
          [Work, { more: more('/work', 'work') }],
          [ClientShowcase, { limit: 3, more: more('/work', 'work') }],
          [Labs, { limit: 3, more: more('/labs', 'labs') }],
          [LinkedInPosts, { limit: 2 }],
          [Process],
          [About, { more: more('/about', 'about') }],
          [FinalCta],
        ]}
      />
      <Footer site={site} />
    </>
  );
}
