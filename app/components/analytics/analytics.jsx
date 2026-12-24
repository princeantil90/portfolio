import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { Button } from '~/components/button';
import { Text } from '~/components/text';
import { CONSENT_KEY, CONSENT_OPEN_EVENT, hasTrackers as anyTrackers } from '~/lib/consent';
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

/** Which Google tools receive events; null until the visitor consents. */
let mode = null;

/**
 * Fire an analytics event. A no-op until consent; after that GA4 gets gtag() events and
 * GTM gets dataLayer objects it can trigger on. Safe to call before the scripts load.
 */
export function track(event, params = {}) {
  if (typeof window === 'undefined' || !mode) return;
  // A lead carries one ID to every tool, so a later server-side copy (Conversions API) is deduplicated.
  const data = event === 'generate_lead' ? { event_id: newEventId(), ...params } : params;
  if (mode.ga4) window.gtag('event', event, data);
  if (mode.gtm) window.dataLayer.push({ event, ...data });
  if (event === 'generate_lead') {
    if (mode.metaPixel) {
      window.fbq?.('track', 'Lead', { content_name: params.form }, { eventID: data.event_id });
    }
    if (mode.linkedinConversion) {
      window.lintrk?.('track', { conversion_id: Number(mode.linkedinConversion) });
    }
  }
}

const newEventId = () =>
  globalThis.crypto?.randomUUID?.() ??
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

/** Meta needs its own page view on every route change (it has no single-page support). */
export function trackPageView(params) {
  track('page_view', params);
  if (mode?.metaPixel) window.fbq?.('track', 'PageView');
}

/**
 * Banner wording: the editor's text (or a default), plus a sentence naming the ad pixels whenever
 * one is configured, so the visitor always knows what they agree to.
 */
export function consentMessage(tracking = {}) {
  const base =
    tracking.consentText ||
    'I use analytics to understand which content helps merchants. Nothing is tracked until you agree.';
  const ads = [tracking.linkedin && 'LinkedIn', tracking.metaPixel && 'Meta'].filter(Boolean);
  if (!ads.length) return base;
  return `${base} Accepting also allows ${ads.join(' and ')} ad measurement, to see which posts bring visitors.`;
}

/**
 * Runs the moment consent is given: sets Consent Mode defaults and queues the Google tag
 * config and pixel calls, so events fired before the scripts load are kept. Loading happens later, on idle.
 */
export function startTracking(tracking) {
  if (mode) return;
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
  if (tracking.gtm) window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  if (tracking.ga4) {
    window.gtag('js', new Date());
    // Page views are sent manually on route changes (single-page navigation).
    window.gtag('config', tracking.ga4, { send_page_view: false });
  }
  if (tracking.clarity) {
    window.clarity =
      window.clarity ||
      function clarity() {
        (window.clarity.q = window.clarity.q || []).push(arguments);
      };
  }
  if (tracking.linkedin) {
    window._linkedin_partner_id = tracking.linkedin;
    window._linkedin_data_partner_ids = [tracking.linkedin];
    window.lintrk =
      window.lintrk ||
      function lintrk(a, b) {
        (window.lintrk.q = window.lintrk.q || []).push([a, b]);
      };
  }
  if (tracking.metaPixel && !window.fbq) {
    const fbq = function fbq() {
      fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments);
    };
    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = '2.0';
    window.fbq = fbq;
    window._fbq = fbq;
    window.fbq('init', tracking.metaPixel);
  }
  mode = {
    ga4: Boolean(tracking.ga4),
    gtm: Boolean(tracking.gtm),
    metaPixel: Boolean(tracking.metaPixel),
    linkedinConversion: tracking.linkedin ? tracking.linkedinConversion || '' : '',
  };
}

/** Test helper: forget consent state between unit tests. */
export function stopTrackingForTests() {
  mode = null;
  loaded = false;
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

/** Field Core Web Vitals, sent as one GA4 event per metric (reported when final, e.g. on page hide). */
function reportWebVitals() {
  import('web-vitals')
    .then(({ onCLS, onINP, onLCP }) => {
      const send = metric =>
        track('web_vitals', {
          metric_name: metric.name,
          // CLS is a small decimal; GA4 sums integers, so it is sent ×1000 as is common practice.
          value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
          metric_id: metric.id,
          metric_rating: metric.rating,
          non_interaction: true,
        });
      onCLS(send);
      onINP(send);
      onLCP(send);
    })
    .catch(() => {});
}

let loaded = false;

function loadTrackers(tracking) {
  if (loaded) return;
  loaded = true;
  startTracking(tracking);
  if (tracking.gtm) {
    loadScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tracking.gtm)}`);
  }
  if (tracking.ga4) {
    loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tracking.ga4)}`);
  }
  if (tracking.ga4 || tracking.gtm) reportWebVitals();
  if (tracking.clarity) loadScript(`https://www.clarity.ms/tag/${encodeURIComponent(tracking.clarity)}`);
  if (tracking.linkedin) loadScript('https://snap.licdn.com/li.lms-analytics/insight.min.js');
  if (tracking.metaPixel) loadScript('https://connect.facebook.net/en_US/fbevents.js');
}

/**
 * Loads analytics after the page is idle (never blocking rendering).
 * Visitors in opt-in regions see a consent banner first; elsewhere analytics loads directly.
 */
export function Analytics({ tracking = {}, consentRequired }) {
  const location = useLocation();
  const [consent, setConsent] = useState(null);
  const hasTrackers = anyTrackers(tracking);
  const bannerRef = useRef(null);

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
    if (consent !== 'granted') return;
    startTracking(tracking);
    onIdle(() => loadTrackers(tracking));
  }, [consent, tracking]);

  // SPA page views: once per page, even if the visitor re-accepts in Cookie settings.
  const lastPageView = useRef(null);
  useEffect(() => {
    if (consent !== 'granted' || !(tracking.ga4 || tracking.gtm || tracking.metaPixel)) return;
    if (lastPageView.current === location.pathname) return;
    lastPageView.current = location.pathname;
    onIdle(() =>
      trackPageView({
        page_location: window.location.href,
        page_path: location.pathname,
        page_title: document.title,
      })
    );
  }, [consent, location.pathname, tracking.ga4, tracking.gtm, tracking.metaPixel]);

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

  // While the banner is open, reserve its height at the bottom of the page so focused links
  // scroll above it instead of behind it (WCAG 2.4.11), and the page can scroll past it.
  useEffect(() => {
    const el = bannerRef.current;
    if (consent !== 'pending' || !el) return;
    const root = document.documentElement;
    const update = () => {
      const offset = window.innerHeight - el.getBoundingClientRect().top;
      root.style.setProperty('--consentOffset', `${Math.max(0, Math.ceil(offset))}px`);
    };
    update();
    root.dataset.consentOpen = '';
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      root.style.removeProperty('--consentOffset');
      delete root.dataset.consentOpen;
    };
  }, [consent]);

  // The footer's "Cookie settings" button shows the banner again.
  useEffect(() => {
    const open = () => setConsent('pending');
    window.addEventListener(CONSENT_OPEN_EVENT, open);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, open);
  }, []);

  const decide = value => {
    try {
      localStorage.setItem(CONSENT_KEY, value);
    } catch {
      // ignore
    }
    // Withdrawing consent once trackers have loaded: a reload is the only way to unload them.
    if (value === 'denied' && mode) {
      window.location.reload();
      return;
    }
    setConsent(value);
  };

  if (consent !== 'pending') return null;

  return (
    <aside ref={bannerRef} className={styles.banner} aria-label="Cookie consent" role="region">
      <Text size="s" as="p" className={styles.text}>
        {consentMessage(tracking)}{' '}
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
