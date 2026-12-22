// EEA, UK and Switzerland require opt-in before analytics cookies (GDPR / ePrivacy).
const OPT_IN_COUNTRIES = new Set(
  'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(
    ' '
  )
);

/** Unknown country → ask for consent, to stay on the safe side. */
export function needsConsent(country) {
  if (!country || country === 'XX' || country === 'T1') return true;
  return OPT_IN_COUNTRIES.has(String(country).toUpperCase());
}

export const CONSENT_KEY = 'pa-consent';

/** Fired by the footer's "Cookie settings" button to show the consent banner again. */
export const CONSENT_OPEN_EVENT = 'pa:consent-open';

export const hasTrackers = (tracking = {}) =>
  Boolean(tracking.ga4 || tracking.gtm || tracking.clarity || tracking.linkedin || tracking.metaPixel);
