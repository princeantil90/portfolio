import { data, Link as RouterLink, redirect, useLoaderData } from 'react-router';
import { Button } from '~/components/button';
import { Heading } from '~/components/heading';
import { Icon } from '~/components/icon';
import { PostCard } from '~/components/post-card';
import { Reveal } from '~/components/reveal';
import { Section } from '~/components/section';
import { Text } from '~/components/text';
import { getPosts, getSite } from '~/lib/cms.server';
import { LinkedInPosts } from '~/routes/home/sections';
import { RichTitle, plainTitle } from '~/lib/rich-text';
import { absoluteUrl, breadcrumbSchema, buildMeta, graph, serializeJsonLd, siteFromMatches } from '~/lib/seo';
import styles from './articles.module.css';

const hrefFor = ({ category, page }) => {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return `/insights${query ? `?${query}` : ''}`;
};

export async function loader({ request, context }) {
  const env = context.cloudflare.env;
  const url = new URL(request.url);
  const requestedPage = Number(url.searchParams.get('page') || 1);
  const requestedCategory = (url.searchParams.get('category') || '').slice(0, 80);
  const [site, result] = await Promise.all([
    getSite(env),
    getPosts(env, { page: requestedPage, category: requestedCategory }),
  ]);

  // Keep one canonical URL per listing: unknown categories and out-of-range pages redirect.
  if ((requestedCategory && !result.category) || result.pageOutOfRange) {
    throw redirect(hrefFor({ category: result.category?.slug, page: result.page }), 301);
  }

  const path = hrefFor({ category: result.category?.slug, page: result.page });
  const blogTitle = plainTitle(site.sections.blogTitle) || 'Insights';
  return data({
    ...result,
    path,
    title: site.sections.blogTitle,
    intro: site.sections.blogIntro,
    // LinkedIn notes close the first page of the full listing.
    linkedin:
      result.page === 1 && !result.category
        ? {
            linkedinPosts: site.linkedinPosts,
            social: site.social,
            sections: { linkedinTitle: site.sections.linkedinTitle, linkedinIntro: site.sections.linkedinIntro },
          }
        : null,
    jsonLd: graph(
      {
        '@type': 'Blog',
        '@id': `${absoluteUrl(site, '/insights')}#blog`,
        name: blogTitle,
        description: site.sections.blogIntro,
        url: absoluteUrl(site, '/insights'),
        author: { '@id': `${site.seo.siteUrl}/#person` },
        blogPost: result.posts.map(post => ({
          '@type': 'BlogPosting',
          headline: post.title,
          url: absoluteUrl(site, `/insights/${post.slug}`),
          datePublished: post.date,
        })),
      },
      breadcrumbSchema(site, [
        { name: 'Home', path: '/' },
        { name: blogTitle, path: '/insights' },
        ...(result.category ? [{ name: result.category.name, path }] : []),
      ])
    ),
  });
}

export const meta = ({ data: loaderData, matches }) => {
  const site = siteFromMatches(matches);
  const base = plainTitle(loaderData?.title) || 'Insights';
  const title = [loaderData?.category?.name, base, loaderData?.page > 1 ? `Page ${loaderData.page}` : '']
    .filter(Boolean)
    .join(' · ');
  return buildMeta({ site, title, description: loaderData?.intro, path: loaderData?.path || '/insights' });
};

export default function Articles() {
  const { posts, page, totalPages, allTotal, categories, category, title, intro, linkedin, jsonLd } = useLoaderData();
  const showFeatured = page === 1 && !category && posts.length > 0;
  const featured = showFeatured ? (posts.find(post => post.featured) ?? posts[0]) : null;
  const rest = featured ? posts.filter(post => post !== featured) : posts;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <Section className={styles.articles}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>
            <Icon icon="sparkle" size={16} /> Blog
          </p>
          <Heading level={1} as="h1" className={styles.title}>
            <RichTitle text={title || 'Insights'} />
          </Heading>
          {intro && (
            <Text as="p" size="l" className={styles.intro}>
              {intro}
            </Text>
          )}
          <a className={styles.rss} href="/rss.xml">
            <Icon icon="rss" size={16} /> Subscribe via RSS
          </a>
        </header>

        {categories.length > 1 && (
          <nav className={styles.filters} aria-label="Filter by topic">
            <RouterLink
              to="/insights"
              className={styles.filter}
              aria-current={!category ? 'page' : undefined}
              preventScrollReset
            >
              All <span>{allTotal}</span>
            </RouterLink>
            {categories.map(cat => (
              <RouterLink
                key={cat.slug}
                to={hrefFor({ category: cat.slug })}
                className={styles.filter}
                aria-current={category?.slug === cat.slug ? 'page' : undefined}
                preventScrollReset
              >
                {cat.name} <span>{cat.count}</span>
              </RouterLink>
            ))}
          </nav>
        )}

        {posts.length === 0 ? (
          <div className={styles.empty}>
            <span className={styles.emptyIcon}>
              <Icon icon="chat" size={28} />
            </span>
            <Heading level={4} as="h2">
              Articles are on the way
            </Heading>
            <Text as="p" className={styles.intro}>
              I’m writing up practical guides on eCommerce performance, replatforming and AI agents. In the
              meantime, I’m happy to answer your question directly.
            </Text>
            <Button href="/contact" iconEnd="arrow-right">
              Ask me anything
            </Button>
          </div>
        ) : (
          <>
            {featured && (
              <Reveal className={styles.featured}>
                <PostCard post={featured} variant="featured" headingLevel={2} priority />
              </Reveal>
            )}
            {rest.length > 0 && (
              <div className={styles.grid}>
                {rest.map((post, index) => (
                  <Reveal key={post.slug} delay={(index % 3) * 4}>
                    <PostCard post={post} headingLevel={2} />
                  </Reveal>
                ))}
              </div>
            )}
          </>
        )}

        {totalPages > 1 && (
          <nav className={styles.pagination} aria-label="Pagination">
            {page > 1 ? (
              <RouterLink to={hrefFor({ category: category?.slug, page: page - 1 })} rel="prev" className={styles.pageLink}>
                <Icon icon="arrow-left" size={16} /> Newer
              </RouterLink>
            ) : (
              <span />
            )}
            <span className={styles.pageCount}>
              Page {page} of {totalPages}
            </span>
            {page < totalPages ? (
              <RouterLink to={hrefFor({ category: category?.slug, page: page + 1 })} rel="next" className={styles.pageLink}>
                Older <Icon icon="arrow-right" size={16} />
              </RouterLink>
            ) : (
              <span />
            )}
          </nav>
        )}

        <Reveal className={styles.cta}>
          <div>
            <Heading level={4} as="h2">
              Have a store problem you want solved?
            </Heading>
            <Text as="p" className={styles.intro}>
              Tell me what’s slowing you down. I reply within one business day.
            </Text>
          </div>
          <Button href="/contact" iconEnd="arrow-right" iconHoverShift data-track="cta_blog_index">
            Start a conversation
          </Button>
        </Reveal>
      </Section>
      {linkedin && <LinkedInPosts site={linkedin} tone="raised" />}
    </>
  );
}
