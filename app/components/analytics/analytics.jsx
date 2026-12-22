import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { Button } from '~/components/button';
import { Text } from '~/components/text';
import { CONSENT_KEY } from '~/lib/consent';
import styles from './analytics.module.css';

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
const ATTRIBUTION_KEY = 'pa-attribution';

/** Remember where a visitor came from for the length of their session, for lead attribution. */
export function captureAttribution() {
  try {
    const params = new URLSearchParams(window.location.search);
    const utm = {};
    for (const key of UTM_KEYS) {
      const value = params.get(key);
      if (value) utm[key.replace('utm_', '')] = value.slice(0, 120);
    }
    if (Object.keys(utm).length) {
      sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(utm));
    } else if (!sessionStorage.getItem(ATTRIBUTION_KEY) && document.referrer) {
      const ref = new URL(document.referrer);
      if (ref.hostname !== window.location.hostname) {
        sessionStorage.setItem(
          ATTRIBUTION_KEY,
          JSON.stringify({ source: ref.hostname, medium: 'referral' })
        );
      }
    }
  } catch {
    // Storage can be unavailable (private mode); attribution is best-effort.
  }
}

export function getAttribution() {
  try {
    return JSON.parse(sessionStorage.getItem(ATTRIBUTION_KEY) || '{}');
  } catch {
    return {};
  }
}

/** Fire an analytics event. Safe to call before (or without) analytics loading. */
export function track(event, params = {}) {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag === 'function') {
    window.gtag('event', event, params);
  } else {
    window.dataLayer.push({ event, ...params });
  }
  if (event === 'generate_lead') {
    window.lintrk?.('track', { conversion_id: params.conversion_id });
    window.fbq?.('track', 'Lead');
  }
}

function loadScript(src) {
  const script = document.createElement('script');
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

function onIdle(callback) {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(callback, { timeout: 4000 });
  } else {
    setTimeout(callback, 2000);
  }
}

let loaded = false;

function loadTrackers(tracking) {
  if (loaded) return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
  });

  if (tracking.gtm) {
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    loadScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tracking.gtm)}`);
  }
  if (tracking.ga4) {
    window.gtag('js', new Date());
    // Page views are sent manually on route changes (single-page navigation).
    window.gtag('config', tracking.ga4, { send_page_view: false });
    loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tracking.ga4)}`);
  }
  if (tracking.clarity) {
    window.clarity =
      window.clarity ||
      function clarity() {
        (window.clarity.q = window.clarity.q || []).push(arguments);
      };
    loadScript(`https://www.clarity.ms/tag/${encodeURIComponent(tracking.clarity)}`);
  }
  if (tracking.linkedin) {
    window._linkedin_partner_id = tracking.linkedin;
    window._linkedin_data_partner_ids = [tracking.linkedin];
    window.lintrk =
      window.lintrk ||
      function lintrk(a, b) {
        (window.lintrk.q = window.lintrk.q || []).push([a, b]);
      };
    loadScript('https://snap.licdn.com/li.lms-analytics/insight.min.js');
  }
  if (tracking.metaPixel) {
    const fbq = function fbq() {
      fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments);
    };
    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = '2.0';
    window.fbq = window.fbq || fbq;
    window._fbq = window.fbq;
    window.fbq('init', tracking.metaPixel);
    loadScript('https://connect.facebook.net/en_US/fbevents.js');
  }
}

/**
 * Loads analytics after the page is idle (never blocking rendering).
 * Visitors in opt-in regions see a consent banner first; elsewhere analytics loads directly.
 */
export function Analytics({ tracking = {}, consentRequired }) {
  const location = useLocation();
  const [consent, setConsent] = useState(null);
  const hasTrackers = Boolean(
    tracking.ga4 || tracking.gtm || tracking.clarity || tracking.linkedin || tracking.metaPixel
  );

  useEffect(() => {
    if (!hasTrackers) return;
    let stored;
    try {
      stored = localStorage.getItem(CONSENT_KEY);
    } catch {
      stored = null;
    }
    setConsent(stored ?? (consentRequired ? 'pending' : 'granted'));
  }, [consentRequired, hasTrackers]);

  useEffect(() => {
    if (consent === 'granted') onIdle(() => loadTrackers(tracking));
  }, [consent, tracking]);

  // SPA page views.
  useEffect(() => {
    if (consent !== 'granted' || !tracking.ga4) return;
    onIdle(() =>
      track('page_view', {
        page_location: window.location.href,
        page_path: location.pathname,
        page_title: document.title,
      })
    );
  }, [consent, location.pathname, tracking.ga4]);

  // Delegated click tracking for anything marked data-track, plus outbound, mail, phone and WhatsApp links.
  useEffect(() => {
    const onClick = event => {
      const el = event.target.closest?.('a, button');
      if (!el) return;
      const name = el.getAttribute('data-track');
      const href = el.getAttribute('href') || '';
      if (name) track(name, { label: el.textContent?.trim().slice(0, 80) });
      else if (href.startsWith('mailto:')) track('contact_email');
      else if (href.startsWith('tel:')) track('contact_phone');
      else if (href.includes('wa.me')) track('contact_whatsapp');
      else if (/^https?:\/\//.test(href) && !href.includes(window.location.hostname)) {
        track('click_outbound', { link_url: href });
      }
    };
    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true });
  }, []);

  const decide = value => {
    try {
      localStorage.setItem(CONSENT_KEY, value);
    } catch {
      // ignore
    }
    setConsent(value);
  };

  if (consent !== 'pending') return null;

  return (
    <aside className={styles.banner} aria-label="Cookie consent" role="region">
      <Text size="s" as="p" className={styles.text}>
        {tracking.consentText ||
          'I use analytics to understand which content helps merchants. Nothing is tracked until you agree.'}{' '}
        <a href="/privacy">Privacy policy</a>
      </Text>
      <div className={styles.actions}>
        <Button secondary onClick={() => decide('denied')}>
          Decline
        </Button>
        <Button onClick={() => decide('granted')}>Accept</Button>
      </div>
    </aside>
  );
}
