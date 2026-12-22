import { useEffect, useRef } from 'react';
import { useTheme } from '~/components/theme-provider';

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let scriptPromise;

function loadTurnstile() {
  if (typeof window === 'undefined') return Promise.reject(new Error('ssr'));
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.turnstile);
    script.onerror = () => {
      scriptPromise = undefined;
      reject(new Error('Turnstile failed to load'));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/**
 * Cloudflare Turnstile: privacy-friendly bot check that is invisible for almost every human.
 * It adds a hidden `cf-turnstile-response` field to the surrounding form.
 */
export function Turnstile({ siteKey }) {
  const ref = useRef();
  const { theme } = useTheme();

  useEffect(() => {
    if (!siteKey || !ref.current) return;
    let widgetId;
    let cancelled = false;
    loadTurnstile()
      .then(turnstile => {
        if (cancelled || !ref.current) return;
        widgetId = turnstile.render(ref.current, {
          sitekey: siteKey,
          theme: theme === 'light' ? 'light' : 'dark',
          appearance: 'interaction-only',
          action: 'contact',
          'refresh-expired': 'auto',
        });
      })
      .catch(error => console.warn('[turnstile]', error.message));
    return () => {
      cancelled = true;
      if (widgetId !== undefined) window.turnstile?.remove(widgetId);
    };
  }, [siteKey, theme]);

  if (!siteKey) return null;
  return <div ref={ref} style={{ minHeight: 0 }} />;
}
