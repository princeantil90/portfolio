import { data, useLoaderData } from 'react-router';
import { Footer } from '~/components/footer';
import { getPost, getSite } from '~/lib/cms.server';
import { addHeadingIds, extractToc } from '~/components/prose';
import { articleSchema, breadcrumbSchema, buildMeta, graph, siteFromMatches } from '~/lib/seo';
import { plainTitle } from '~/lib/rich-text';
import { Article } from './article';

export async function loader({ params, context }) {
  const env = context.cloudflare.env;
  const [post, site] = await Promise.all([getPost(env, params.slug), getSite(env)]);
  if (!post) throw new Response('Not found', { status: 404 });

  const path = `/insights/${post.slug}`;
  const content = addHeadingIds(post.content);
  return data({
    post: { ...post, content },
    toc: extractToc(content),
    author: {
      name: site.identity.name,
      role: site.identity.role,
      headline: site.identity.headline,
      avatar: site.identity.avatar,
      linkedin: site.social?.find(s => /linkedin/i.test(s.label))?.url ?? '',
    },
    blogTitle: plainTitle(site.sections.blogTitle) || 'Insights',
    url: `${site.seo.siteUrl.replace(/\/+$/, '')}${path}`,
    jsonLd: graph(
      articleSchema(site, post, path),
      breadcrumbSchema(site, [
        { name: 'Home', path: '/' },
        { name: plainTitle(site.sections.blogTitle) || 'Insights', path: '/insights' },
        { name: post.title, path },
      ])
    ),
  });
}

export const meta = ({ data: loaderData, matches }) => {
  const post = loaderData?.post;
  if (!post) return [{ title: 'Article not found' }];
  const tags = [
    { property: 'article:published_time', content: post.date },
    { property: 'article:modified_time', content: post.modified || post.date },
    ...(post.categories ?? []).map(cat => ({ property: 'article:section', content: cat.name })),
  ];
  return [
    ...buildMeta({
      site: siteFromMatches(matches),
      title: post.seo?.title || post.title,
      description: post.seo?.description || post.excerpt,
      path: `/insights/${post.slug}`,
      image: post.seo?.image || post.image,
      type: 'article',
      noindex: post.seo?.noindex,
    }),
    ...tags.filter(tag => tag.content),
  ];
};

export default function ArticleRoute() {
  const loaderData = useLoaderData();
  return (
    <>
      <Article {...loaderData} />
      <Footer />
    </>
  );
}

export { RouteError as ErrorBoundary } from '~/layouts/error';
