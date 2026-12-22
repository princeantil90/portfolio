import { useLoaderData } from 'react-router';
import { Footer } from '~/components/footer';
import { breadcrumbSchema, buildMeta, graph, serializeJsonLd, siteFromMatches } from '~/lib/seo';
import { SectionStack } from './sections';

/**
 * Shared pieces for the dedicated pages (/services, /ai, /work, /labs, /about, /certifications).
 * Loaders stay in each route file so server-only CMS code never reaches the client bundle.
 */

/** Loader payload: the site plus JSON-LD with a breadcrumb and any page-specific nodes. */
export function pageData(site, name, path, nodes = []) {
  const page = site.pages[name];
  const crumbs = breadcrumbSchema(site, [
    { name: 'Home', path: '/' },
    { name: page.title.replace(/\*/g, ''), path },
  ]);
  return { site, name, path, jsonLd: graph(crumbs, ...nodes) };
}

/** Route `meta` for a dedicated page. */
export function pageMeta({ data: loaderData, matches }) {
  const site = loaderData?.site ?? siteFromMatches(matches);
  const page = site?.pages?.[loaderData?.name];
  return buildMeta({
    site,
    title: page?.seoTitle,
    description: page?.seoDescription || page?.intro,
    path: loaderData?.path,
  });
}

/** Which homepage section copy each page's own title and intro replace. */
const COPY_KEYS = {
  services: ['servicesTitle', 'servicesIntro'],
  ai: ['aiTitle', 'aiIntro'],
  work: ['projectsTitle', 'projectsIntro'],
  labs: ['labsTitle', 'labsIntro'],
  certifications: ['certsTitle', 'certsIntro'],
};

/** The site with the page's own title and intro in place of the homepage section copy. */
export function withPageCopy(site, name) {
  const page = site.pages?.[name];
  if (!page) return site;
  if (name === 'about') return { ...site, about: { ...site.about, heading: page.title } };
  const keys = COPY_KEYS[name];
  if (!keys) return site;
  return { ...site, sections: { ...site.sections, [keys[0]]: page.title, [keys[1]]: page.intro } };
}

/**
 * Page body: the sections in order (first one carries the page h1), alternating flat tones,
 * then the footer. `items` is the SectionStack list: [Component, props?][].
 */
export function DedicatedPage({ items }) {
  const { site: rawSite, name, jsonLd } = useLoaderData();
  const site = withPageCopy(rawSite, name);
  const [[First, firstProps = {}], ...rest] = items;
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <SectionStack site={site} items={[[First, { headingLevel: 1, ...firstProps }], ...rest]} />
      <Footer site={site} />
    </>
  );
}
