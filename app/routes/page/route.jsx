import { data, useLoaderData } from 'react-router';
import { Heading } from '~/components/heading';
import { Prose, addHeadingIds } from '~/components/prose';
import { Section } from '~/components/section';
import { getPage, getSite } from '~/lib/cms.server';
import { buildMeta, serializeJsonLd, simplePageSchema, siteFromMatches } from '~/lib/seo';
import { formatDate } from '~/utils/date';
import styles from './page.module.css';

export async function loader({ params, context }) {
  const env = context.cloudflare.env;
  const [page, site] = await Promise.all([getPage(env, params.slug), getSite(env)]);
  if (!page) throw new Response('Not found', { status: 404 });
  return data({
    page: { ...page, content: addHeadingIds(page.content) },
    jsonLd: simplePageSchema(site, { name: page.title, description: page.seo?.description, path: `/${page.slug}` }),
  });
}

export const meta = ({ data: loaderData, matches }) => {
  const page = loaderData?.page;
  if (!page) return [{ title: 'Page not found' }];
  return buildMeta({
    site: siteFromMatches(matches),
    title: page.seo?.title || page.title,
    description: page.seo?.description,
    path: `/${page.slug}`,
    image: page.seo?.image,
    noindex: page.seo?.noindex,
  });
};

export default function Page() {
  const { page, jsonLd } = useLoaderData();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <Section as="article" className={styles.page}>
        <header className={styles.header}>
          <Heading level={1} as="h1" className={styles.title}>
            {page.title}
          </Heading>
          {page.modified && (
            <p className={styles.updated}>
              Last updated <time dateTime={page.modified}>{formatDate(page.modified)}</time>
            </p>
          )}
        </header>
        <Prose html={page.content} className={styles.prose} />
      </Section>
    </>
  );
}

export { RouteError as ErrorBoundary } from '~/layouts/error';
