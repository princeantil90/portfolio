import { Link as RouterLink, useRouteLoaderData } from 'react-router';
import { VisuallyHidden } from '~/components/visually-hidden';
import { Icon } from '~/components/icon';
import { CONSENT_OPEN_EVENT, hasTrackers } from '~/lib/consent';
import { socialIcon } from '~/layouts/navbar/nav-data';
import { classes } from '~/utils/style';
import styles from './footer.module.css';

export const Footer = ({ className, site: siteProp }) => {
  const root = useRouteLoaderData('root');
  const site = siteProp ?? root?.site;
  if (!site) return null;
  const { identity, nav = [], social = [], company, local } = site;

  return (
    <footer className={classes(styles.footer, className)}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <RouterLink to="/" className={styles.logo}>
            <span className={styles.seal} aria-hidden>
              pa
            </span>
            <span className={styles.wordmark}>
              {identity.name}
              <sup aria-hidden>®</sup>
            </span>
            <VisuallyHidden>, home</VisuallyHidden>
          </RouterLink>
          <p className={styles.headline}>{identity.headline}</p>
          {identity.availability && (
            <p className={styles.available}>
              <span aria-hidden /> {identity.availability}
            </p>
          )}
        </div>

        <nav className={styles.column} aria-label="Footer">
          <h2 className={styles.columnTitle}>Explore</h2>
          {nav.map(item => (
            <RouterLink key={item.href} to={item.href} className={styles.link}>
              {item.label}
            </RouterLink>
          ))}
          <RouterLink to="/labs" className={styles.link}>
            Labs
          </RouterLink>
          <RouterLink to="/ai#readiness" className={styles.link}>
            AI readiness check
          </RouterLink>
          <RouterLink to="/certifications" className={styles.link}>
            Certifications
          </RouterLink>
        </nav>

        <div className={styles.column}>
          <h2 className={styles.columnTitle}>Contact</h2>
          {identity.email && (
            <a className={styles.link} href={`mailto:${identity.email}`}>
              <Icon icon="mail" size={18} /> {identity.email}
            </a>
          )}
          {identity.phone && (
            <a className={styles.link} href={`tel:${identity.phone.replace(/[^\d+]/g, '')}`}>
              <Icon icon="phone" size={18} /> {identity.phone}
            </a>
          )}
          {identity.whatsapp && (
            <a
              className={styles.link}
              href={`https://wa.me/${identity.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Icon icon="whatsapp" size={18} /> WhatsApp
            </a>
          )}
          {identity.location && (
            <span className={styles.link} data-static>
              <Icon icon="map-pin" size={18} /> {identity.location}
            </span>
          )}
        </div>

        <div className={styles.column}>
          <h2 className={styles.columnTitle}>Elsewhere</h2>
          {social.map(({ label, url }) => (
            // rel="me": these profiles belong to the site owner (identity verification on LinkedIn, Mastodon etc.).
            <a key={url} className={styles.link} href={url} target="_blank" rel="me noopener noreferrer">
              <Icon icon={socialIcon(label)} size={18} /> {label}
            </a>
          ))}
          {local?.gbpUrl && (
            <a className={styles.link} href={local.gbpUrl} target="_blank" rel="noopener noreferrer">
              <Icon icon="map-pin" size={18} /> Google Business Profile
            </a>
          )}
          {company?.url && (
            <a
              className={styles.link}
              href={`${company.url}${company.url.includes('?') ? '&' : '?'}utm_source=princeantil&utm_medium=portfolio&utm_campaign=footer`}
              target="_blank"
              rel="noopener"
            >
              <Icon icon="globe" size={18} /> {company.name}
            </a>
          )}
        </div>
      </div>

      <div className={styles.bottom}>
        <span suppressHydrationWarning>
          © {new Date().getFullYear()} {identity.name}. All rights reserved.
        </span>
        <span className={styles.legalLinks}>
          <RouterLink to="/accessibility" className={styles.legal}>
            Accessibility
          </RouterLink>
          <RouterLink to="/privacy" className={styles.legal}>
            Privacy
          </RouterLink>
          {hasTrackers(site.tracking) && (
            <button
              type="button"
              className={styles.legal}
              onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}
            >
              Cookie settings
            </button>
          )}
        </span>
      </div>
    </footer>
  );
};
