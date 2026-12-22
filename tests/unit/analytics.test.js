import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { startTracking, stopTrackingForTests, track } from '~/components/analytics/analytics';

describe('track()', () => {
  beforeEach(() => {
    globalThis.window = { dataLayer: undefined };
  });
  afterEach(() => {
    stopTrackingForTests();
    delete globalThis.window;
  });

  it('records nothing before consent', () => {
    track('form_start', { form: 'contact' });
    expect(window.dataLayer ?? []).toEqual([]);
  });

  it('sends GA4 events through gtag the moment consent is given, before any script loads', () => {
    startTracking({ ga4: 'G-TEST0000' });
    track('form_start', { form: 'contact' });
    const events = window.dataLayer.map(e => Array.from(e)).filter(e => e[0] === 'event');
    expect(events).toEqual([['event', 'form_start', { form: 'contact' }]]);
  });

  it('sends GTM events as dataLayer objects GTM can trigger on', () => {
    startTracking({ gtm: 'GTM-K7Q2P9' });
    track('generate_lead', { form: 'contact' });
    expect(window.dataLayer).toContainEqual({ event: 'generate_lead', form: 'contact' });
  });

  it('sets denied ad-related Consent Mode defaults before config', () => {
    startTracking({ ga4: 'G-TEST0000' });
    const layer = window.dataLayer.map(e => (e && 'length' in e ? Array.from(e) : e));
    const consentAt = layer.findIndex(e => e[0] === 'consent');
    const configAt = layer.findIndex(e => e[0] === 'config');
    expect(consentAt).toBeGreaterThanOrEqual(0);
    expect(consentAt).toBeLessThan(configAt);
    expect(layer[consentAt][2]).toMatchObject({ ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  });
});
