import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { Button } from '~/components/button';
import { Icon } from '~/components/icon';
import styles from './mobile-cta.module.css';

/** Thumb-reachable call-to-action bar for phones, shown once the visitor starts scrolling. */
export function MobileCta({ site }) {
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(false);
  const whatsapp = site?.identity?.whatsapp;
  const hidden = pathname === '/contact' || pathname === '/ai-readiness';

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 480);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (hidden) return null;

  return (
    <div className={styles.bar} data-visible={visible} aria-hidden={!visible}>
      <Button
        className={styles.primary}
        href="/contact"
        data-track="cta_mobile_bar"
        tabIndex={visible ? 0 : -1}
      >
        Let&apos;s talk shop
      </Button>
      {whatsapp && (
        <a
          className={styles.whatsapp}
          href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
            'Hi Prince, I found your portfolio and would like to discuss a project.'
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          tabIndex={visible ? 0 : -1}
        >
          <Icon icon="whatsapp" />
        </a>
      )}
    </div>
  );
}
