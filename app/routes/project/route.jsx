import { data, Link as RouterLink, useLoaderData } from 'react-router';
import { Button } from '~/components/button';
import { Footer } from '~/components/footer';
import { Heading } from '~/components/heading';
import { Icon } from '~/components/icon';
import { Image } from '~/components/image';
import { Prose, addHeadingIds } from '~/components/prose';
import { Reveal } from '~/components/reveal';
import { Section } from '~/components/section';
import { Text } from '~/components/text';
import { getProject, getSite } from '~/lib/cms.server';
import { imageProps } from '~/lib/image';
import {
  breadcrumbSchema,
  buildMeta,
  graph,
  projectSchema,
  serializeJsonLd,
  siteFromMatches,
} from '~/lib/seo';
import styles from './project.module.css';

export async function loader({ params, context }) {
  const env = context.cloudflare.env;
  const [project, site] = await Promise.all([getProject(env, params.slug), getSite(env)]);
  if (!project) throw new Response('Not found', { status: 404 });

  const path = `/projects/${project.slug}`;
  const others = (site.projects ?? []).filter(p => p.slug !== project.slug).slice(0, 2);
  return data({
    project: { ...project, content: addHeadingIds(project.content) },
    others,
    jsonLd: graph(
      projectSchema(site, project, path),
      breadcrumbSchema(site, [
        { name: 'Home', path: '/' },
        { name: 'Work', path: '/#work' },
        { name: project.title, path },
      ])
    ),
  });
}

export const meta = ({ data: loaderData, matches }) => {
  const project = loaderData?.project;
  if (!project) return [{ title: 'Project not found' }];
  return buildMeta({
    site: siteFromMatches(matches),
    title: project.seo?.title || project.title,
    description: project.seo?.description || project.summary,
    path: `/projects/${project.slug}`,
    image: project.seo?.image || project.image,
    type: 'article',
    noindex: project.seo?.noindex,
  });
};

export default function Project() {
  const { project, others, jsonLd } = useLoaderData();
  const hero = imageProps(project.image, '(max-width: 1680px) 100vw, 1680px');
  const facts = [
    ['Client', project.client],
    ['Industry', project.industry],
    ['Platform', project.platform],
    ['Role', project.role],
    ['Year', project.year],
  ].filter(([, value]) => value);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <Section as="article" className={styles.project}>
        <header className={styles.header}>
          <RouterLink to="/#work" className={styles.back}>
            <Icon icon="arrow-left" size={18} /> All work
          </RouterLink>
          <p className={styles.eyebrow}>{project.platform}</p>
          <Heading level={1} as="h1" className={styles.title}>
            {project.title}
          </Heading>
          <Text as="p" size="xl" className={styles.summary}>
            {project.summary}
          </Text>
          <dl className={styles.facts}>
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {project.liveUrl && (
            <Button ghost href={project.liveUrl} iconEnd="external">
              Visit live site
            </Button>
          )}
        </header>

        {hero ? (
          <Image className={styles.hero} {...hero} alt={hero.alt || project.title} reveal />
        ) : (
          <div className={styles.heroFallback} aria-hidden>
            <span>{project.industry || project.platform}</span>
          </div>
        )}

        {project.results?.length > 0 && (
          <Reveal as="dl" className={styles.results}>
            {project.results.map(result => (
              <div key={result.label}>
                <dt>{result.label}</dt>
                <dd>{result.value}</dd>
              </div>
            ))}
          </Reveal>
        )}

        <div className={styles.body}>
          <div className={styles.story}>
            {project.challenge && (
              <Reveal as="section">
                <h2 className={styles.storyTitle}>The challenge</h2>
                <Text as="p" size="l" className={styles.storyText}>
                  {project.challenge}
                </Text>
              </Reveal>
            )}
            {project.solution && (
              <Reveal as="section">
                <h2 className={styles.storyTitle}>The solution</h2>
                <Text as="p" size="l" className={styles.storyText}>
                  {project.solution}
                </Text>
              </Reveal>
            )}
            {project.content && <Prose html={project.content} />}
          </div>
          {project.tech?.length > 0 && (
            <aside className={styles.stack}>
              <h2 className={styles.storyTitle}>Stack</h2>
              <ul>
                {project.tech.map(item => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </aside>
          )}
        </div>

        {project.gallery?.length > 0 && (
          <div className={styles.gallery}>
            {project.gallery.map(image => (
              <Reveal key={image.id}>
                <Image {...imageProps(image, '(max-width: 1040px) 100vw, 1200px')} reveal />
              </Reveal>
            ))}
          </div>
        )}

        <Reveal className={styles.cta}>
          <Heading level={3} as="h2">
            Need something similar?
          </Heading>
          <Text as="p" size="l" className={styles.storyText}>
            I can walk you through how this was built and what it would take for your store.
          </Text>
          <Button
            href={`/contact?type=${encodeURIComponent(project.platform || 'Project')}`}
            iconEnd="arrow-right"
            iconHoverShift
            data-track="cta_case_study"
          >
            Discuss your project
          </Button>
        </Reveal>

        {others.length > 0 && (
          <nav className={styles.others} aria-label="More case studies">
            {others.map(other => (
              <RouterLink key={other.slug} to={`/projects/${other.slug}`} prefetch="intent" className={styles.other}>
                <small>{other.platform}</small>
                <span>{other.title}</span>
                <Icon icon="arrow-right" />
              </RouterLink>
            ))}
          </nav>
        )}
      </Section>
      <Footer />
    </>
  );
}

export { RouteError as ErrorBoundary } from '~/layouts/error';
