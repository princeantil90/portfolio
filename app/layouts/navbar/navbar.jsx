import { useEffect, useMemo, useRef, useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router';
import { Button } from '~/components/button';
import { Icon } from '~/components/icon';
import { tokens } from '~/components/theme-provider/theme';
import { Transition } from '~/components/transition';
import { VisuallyHidden } from '~/components/visually-hidden';
import { useScrollToHash } from '~/hooks';
import { cssProps, msToNum, numToMs } from '~/utils/style';
import { takeEarlyMenu } from './early-menu';
import { NavToggle } from './nav-toggle';
import { ThemeToggle } from './theme-toggle';
import { socialIcon } from './nav-data';
import styles from './navbar.module.css';

export const Navbar = ({ site }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [target, setTarget] = useState();
  const location = useLocation();
  const scrollToHash = useScrollToHash();
  const menuRef = useRef();
  const navLinks = useMemo(() => site?.nav ?? [], [site?.nav]);
  const name = site?.identity?.name ?? '';
  // Small counts beside a few links, e.g. "Projects (10)". Decorative: the link text stays plain.
  const counts = site?.counts ?? {};

  // Derived from the URL, so the server-rendered menu already marks the current page.
  const current = `${location.pathname}${location.hash}`;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Smooth scroll to in-page sections on the homepage.
  useEffect(() => {
    if (!target || location.pathname !== '/') return;
    scrollToHash(target, () => setTarget(null));
  }, [location.pathname, scrollToHash, target]);

  // Mobile menu: lock page scroll, close on Escape, keep focus inside.
  useEffect(() => {
    if (!menuOpen) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    const onKey = event => {
      if (event.key === 'Escape') setMenuOpen(false);
      if (event.key === 'Tab' && menuRef.current) {
        const focusable = menuRef.current.querySelectorAll('a, button');
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  // Close the menu on navigation.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Open it if the visitor tapped the button before React was ready (after the reset above).
  useEffect(() => {
    if (takeEarlyMenu()) setMenuOpen(true);
  }, []);

  const getCurrent = (url = '') => {
    const value =
      current?.endsWith('/') && current.length > 1 ? current.slice(0, -1) : current;
    if (url === value) return 'page';
    if (url.length > 1 && !url.includes('#') && value?.startsWith(`${url}/`))
      return 'page';
    return undefined;
  };

  const handleNavItemClick = event => {
    const hash = event.currentTarget.href.split('#')[1];
    setTarget(null);
    if (hash && location.pathname === '/') {
      setTarget(`#${hash}`);
      event.preventDefault();
    }
    if (menuOpen) setMenuOpen(false);
  };

  return (
    <header className={styles.navbar} data-scrolled={scrolled} data-open={menuOpen}>
      <div className={styles.inner}>
        <RouterLink
          viewTransition
          prefetch="intent"
          to={location.pathname === '/' ? '/#intro' : '/'}
          className={styles.logo}
          onClick={handleNavItemClick}
        >
          <span className={styles.seal} data-seal aria-hidden>
            pa
          </span>
          <span className={styles.wordmark}>
            {name}
            <sup aria-hidden>®</sup>
          </span>
          <VisuallyHidden>, home</VisuallyHidden>
        </RouterLink>

        <nav className={styles.nav} aria-label="Main">
          {navLinks.map(({ label, href }) => (
            <RouterLink
              viewTransition
              prefetch="intent"
              to={href}
              key={label}
              className={styles.navLink}
              aria-current={getCurrent(href)}
              onClick={handleNavItemClick}
            >
              {label}
              {counts[href] > 0 && (
                <sup className={styles.count} aria-hidden>
                  ({String(counts[href]).padStart(2, '0')})
                </sup>
              )}
            </RouterLink>
          ))}
        </nav>

        <div className={styles.actions}>
          <ThemeToggle />
          <RouterLink
            viewTransition
            prefetch="intent"
            to="/contact"
            className={styles.cta}
            data-track="cta_nav"
          >
            <span className={styles.ctaLabel}>Let&apos;s talk</span>
            <span className={styles.ctaIcon} aria-hidden>
              <svg viewBox="0 0 24 24">
                <path
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="square"
                  d="M7 17 17 7M8 7h9v9"
                />
              </svg>
            </span>
          </RouterLink>
          <NavToggle onClick={() => setMenuOpen(!menuOpen)} menuOpen={menuOpen} />
        </div>
      </div>

      <Transition unmount in={menuOpen} timeout={msToNum(tokens.base.durationL)}>
        {({ visible, nodeRef }) => (
          <div
            className={styles.mobileNav}
            data-visible={visible}
            ref={node => {
              nodeRef.current = node;
              menuRef.current = node;
            }}
            id="mobile-menu"
          >
            <nav aria-label="Mobile">
              {navLinks.map(({ label, href }, index) => (
                <RouterLink
                  viewTransition
                  prefetch="intent"
                  to={href}
                  key={label}
                  className={styles.mobileNavLink}
                  data-visible={visible}
                  aria-current={getCurrent(href)}
                  onClick={handleNavItemClick}
                  style={cssProps({
                    transitionDelay: numToMs(
                      Number(msToNum(tokens.base.durationS)) + index * 45
                    ),
                  })}
                >
                  {label}
                </RouterLink>
              ))}
            </nav>
            <div className={styles.mobileFooter} data-visible={visible}>
              <Button
                href="/contact"
                className={styles.mobileCta}
                data-track="cta_mobile_menu"
              >
                Let&apos;s talk
              </Button>
              <div className={styles.socials}>
                {(site?.social ?? []).map(({ label, url }) => (
                  <a
                    key={label}
                    className={styles.socialLink}
                    aria-label={label}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Icon icon={socialIcon(label)} />
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}
      </Transition>
    </header>
  );
};
