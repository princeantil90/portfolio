import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  data,
  isRouteErrorResponse,
  useFetcher,
  useNavigation,
  useRouteError,
  useRouteLoaderData,
} from 'react-router';
import { useEffect } from 'react';
import { ThemeProvider, themeStyles } from '~/components/theme-provider';
import { fontPreloads } from '~/components/theme-provider/theme-provider';
import { Error as ErrorLayout } from '~/layouts/error';
import { Footer } from '~/components/footer';
import { VisuallyHidden } from '~/components/visually-hidden';
import { Navbar } from '~/layouts/navbar';
import { Progress } from '~/components/progress';
import { Analytics, captureAttribution } from '~/components/analytics';
import { MobileCta } from '~/components/mobile-cta';
import { getSite } from '~/lib/cms.server';
import { pickLayout } from '~/lib/layout';
import { earlyMenuScript } from '~/layouts/navbar/early-menu';
import { useNonce } from '~/lib/nonce';
import { readTheme } from '~/lib/theme.server';
import { ScrollTop } from '~/components/scroll-top';
import { SiteLoader, siteLoaderScript } from '~/components/site-loader';
import { needsConsent } from '~/lib/consent';
import styles from './root.module.css';
import './reset.css';
import './global.css';

export const links = () => [
  ...fontPreloads.map(href => ({
    rel: 'preload',
    href,
    as: 'font',
    type: 'font/woff2',
    crossOrigin: '',
  })),
  { rel: 'manifest', href: '/manifest.webmanifest' },
  { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
  { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
  { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
];

export async function loader({ request, context }) {
  const env = context.cloudflare.env;
  const site = await getSite(env);
  const country = request.cf?.country || request.headers.get('CF-IPCountry') || '';

  return data(
    {
      site: pickLayout(site),
      theme: readTheme(request),
      consentRequired: needsConsent(country),
      turnstileSiteKey: env.TURNSTILE_SITE_KEY || '',
    },
    { headers: { 'Cache-Control': 'private, no-cache' } }
  );
}

// The layout data rarely changes between navigations; avoid refetching it on every link click.
export function shouldRevalidate({ formAction, defaultShouldRevalidate }) {
  if (formAction === '/api/set-theme') return false;
  return formAction ? defaultShouldRevalidate : false;
}

const THEME_COLORS = { dark: '#0A0A0A', light: '#FFFFFF' };

export function Layout({ children }) {
  const rootData = useRouteLoaderData('root');
  const nonce = useNonce();
  const fetcher = useFetcher({ key: 'theme' });
  let theme = rootData?.theme ?? 'system';
  // The choice being saved, or the one just saved: root data isn't reloaded after a theme change.
  const chosenTheme = fetcher.formData?.get('theme') ?? fetcher.data?.theme;
  if (chosenTheme) theme = chosenTheme;

  const site = rootData?.site;

  return (
    // The site loader marks <html> before React starts, so its extra attribute is expected.
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="format-detection" content="telephone=no" />
        {theme === 'system' ? (
          <>
            <meta name="theme-color" media="(prefers-color-scheme: dark)" content={THEME_COLORS.dark} />
            <meta name="theme-color" media="(prefers-color-scheme: light)" content={THEME_COLORS.light} />
          </>
        ) : (
          <meta name="theme-color" content={THEME_COLORS[theme]} />
        )}
        <meta
          name="color-scheme"
          content={theme === 'light' ? 'light' : theme === 'dark' ? 'dark' : 'dark light'}
        />
        {site?.seo?.googleVerification && (
          <meta name="google-site-verification" content={site.seo.googleVerification} />
        )}
        {site?.seo?.metaVerification && (
          <meta name="facebook-domain-verification" content={site.seo.metaVerification} />
        )}
        {site?.seo?.bingVerification && (
          <meta name="msvalidate.01" content={site.seo.bingVerification} />
        )}
        <link rel="alternate" type="application/rss+xml" href="/rss.xml" title="Insights" />
        <style dangerouslySetInnerHTML={{ __html: themeStyles }} />
        <Meta />
        <Links nonce={nonce} />
      </head>
      <body data-theme={theme}>
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: `${earlyMenuScript}${siteLoaderScript}` }}
        />
        <SiteLoader name={site?.identity?.name} />
        {children}
        <ScrollRestoration nonce={nonce} />
        <Scripts nonce={nonce} />
      </body>
    </html>
  );
}

export default function App() {
  const { site, theme, consentRequired } = useRouteLoaderData('root');
  const fetcher = useFetcher({ key: 'theme' });
  const { state } = useNavigation();
  const currentTheme = fetcher.formData?.get('theme') ?? fetcher.data?.theme ?? theme;

  function toggleTheme(resolvedTheme) {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    fetcher.submit({ theme: next }, { action: '/api/set-theme', method: 'post' });
  }

  useEffect(() => {
    captureAttribution();
  }, []);

  return (
    <ThemeProvider theme={currentTheme} toggleTheme={toggleTheme}>
      <Progress />
      <VisuallyHidden showOnFocus as="a" className={styles.skip} href="#main-content">
        Skip to main content
      </VisuallyHidden>
      <Navbar site={site} />
      <main
        id="main-content"
        className={styles.container}
        tabIndex={-1}
        data-loading={state === 'loading'}
      >
        <Outlet />
      </main>
      {/* Outside <main> so it is the page's contentinfo landmark. */}
      <Footer site={site} />
      <MobileCta site={site} />
      <ScrollTop />
      <Analytics tracking={site.tracking} consentRequired={consentRequired} />
    </ThemeProvider>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();
  const rootData = useRouteLoaderData('root');
  if (!isRouteErrorResponse(error)) console.error(error);

  return (
    <ThemeProvider theme={rootData?.theme ?? 'system'}>
      <main id="main-content" tabIndex={-1}>
        <ErrorLayout error={error} site={rootData?.site} />
      </main>
      <Footer site={rootData?.site} />
    </ThemeProvider>
  );
}
