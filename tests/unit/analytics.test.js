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
    expect(window.dataLayer.find(e => e.event === 'generate_lead')).toEqual({
      event: 'generate_lead',
      form: 'contact',
      event_id: expect.stringMatching(/^[0-9a-f-]{36}$/),
    });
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

  it('sends one lead to GA4, Meta and LinkedIn with a shared event ID for deduplication', () => {
    const fbq = [];
    const lintrk = [];
    window.fbq = (...args) => fbq.push(args);
    window.lintrk = (...args) => lintrk.push(args);
    startTracking({ ga4: 'G-TEST0000', metaPixel: '123456789012345', linkedin: '1234567', linkedinConversion: '7654321' });
    track('generate_lead', { form: 'contact' });
    const ga = window.dataLayer.map(e => Array.from(e)).find(e => e[0] === 'event' && e[1] === 'generate_lead');
    expect(ga[2].event_id).toMatch(/^[0-9a-f-]{36}$/);
    expect(fbq).toContainEqual(['track', 'Lead', { content_name: 'contact' }, { eventID: ga[2].event_id }]);
    expect(lintrk).toContainEqual(['track', { conversion_id: 7654321 }]);
  });

  it('skips the LinkedIn conversion when no conversion ID is configured', () => {
    const lintrk = [];
    window.lintrk = (...args) => lintrk.push(args);
    startTracking({ linkedin: '1234567' });
    track('generate_lead', { form: 'contact' });
    expect(lintrk).toEqual([]);
  });
});

describe('consent wording', () => {
  it('names advertising measurement only when an ad pixel is configured', async () => {
    const { consentMessage } = await import('~/components/analytics/analytics');
    expect(consentMessage({ ga4: 'G-TEST0000' })).not.toMatch(/LinkedIn|Meta|advert/i);
    expect(consentMessage({ ga4: 'G-TEST0000', linkedin: '1', metaPixel: '2' })).toMatch(/LinkedIn and Meta/);
    const custom = consentMessage({ consentText: 'My own words.', metaPixel: '2' });
    expect(custom).toMatch(/^My own words\. /);
    expect(custom).toMatch(/Meta ad measurement/);
  });
});
