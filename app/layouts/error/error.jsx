import { isRouteErrorResponse, useRouteError, useRouteLoaderData } from 'react-router';
import { Button } from '~/components/button';
import { Footer } from '~/components/footer';
import { Heading } from '~/components/heading';
import { Icon } from '~/components/icon';
import { Text } from '~/components/text';
import styles from './error.module.css';

function describe(error, site) {
  const status = isRouteErrorResponse(error) ? error.status : 500;
  if (status === 404) {
    return {
      status,
      title: site?.sections?.notFoundTitle || 'This page took a wrong turn',
      body:
        site?.sections?.notFoundBody ||
        'The page you’re looking for doesn’t exist or has moved. Here are a few good places to pick up from.',
    };
  }
  if (status === 503) {
    return {
      status,
      title: 'Back in a moment',
      body: 'The site is refreshing its content. Please try again in a few seconds.',
    };
  }
  return {
    status,
    title: 'Something went wrong',
    body: 'An unexpected error stopped this page from loading. It has been logged, and refreshing usually fixes it.',
  };
}

/** Full error page. Never renders raw error details to visitors. */
export function Error({ error, site }) {
  const { status, title, body } = describe(error, site);
  return (
    <>
      <section className={styles.page}>
        <div className={styles.glow} aria-hidden />
        <p className={styles.code} aria-hidden>
          {status}
        </p>
        <Heading level={2} as="h1" className={styles.title} align="center">
          {title}
        </Heading>
        <Text as="p" size="l" className={styles.body} align="center">
          {body}
        </Text>
        <div className={styles.actions}>
          <Button href="/" icon="arrow-left">
            Back to home
          </Button>
          <Button ghost href="/contact" iconEnd="arrow-right">
            Contact me
          </Button>
        </div>
        {status === 404 && (
          <nav className={styles.links} aria-label="Popular pages">
            <a href="/work">
              <Icon icon="layers" size={18} /> Case studies
            </a>
            <a href="/ai">
              <Icon icon="sparkle" size={18} /> AI solutions
            </a>
            <a href="/insights">
              <Icon icon="chat" size={18} /> Insights
            </a>
            <a href="/ai-readiness">
              <Icon icon="chart" size={18} /> AI readiness check
            </a>
          </nav>
        )}
      </section>
      <Footer site={site} />
    </>
  );
}

/** Route-level ErrorBoundary that keeps the navbar and layout. */
export function RouteError() {
  const error = useRouteError();
  const root = useRouteLoaderData('root');
  if (!isRouteErrorResponse(error)) console.error(error);
  return <Error error={error} site={root?.site} />;
}
