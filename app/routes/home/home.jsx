import { useLoaderData } from 'react-router';
import { serializeJsonLd } from '~/lib/seo';
import { Hero, Ticker } from './hero';
import { Journey } from './journey';
import {
  About,
  Certifications,
  ClientShowcase,
  FinalCta,
  Promises,
  SectionStack,
  Testimonials,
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
      <Ticker site={site} />
      {/* About Prince only: proof first (journey, work, certifications, recommendations),
          then who he is and what clients can count on.
          Services, AI, labs and LinkedIn notes live on their own pages. */}
      <SectionStack
        site={site}
        items={[
          [Journey],
          [Work, { moreLimit: 3, more: more('/work', 'work') }],
          [ClientShowcase, { limit: 3, more: more('/work', 'work') }],
          [Certifications, { limit: 6, more: more('/certifications', 'certifications') }],
          [Testimonials, { autoPlay: true }],
          [About, { more: more('/about', 'about') }],
          [Promises],
          [FinalCta],
        ]}
      />
    </>
  );
}
