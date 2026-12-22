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
