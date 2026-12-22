import { describe, expect, it } from 'vitest';
import { detectBot, MIN_FILL_MS, validateLead } from '~/lib/lead-validation';

const good = {
  name: 'Ada Lovelace',
  email: 'Ada@Example.com',
  website: 'shop.example.com',
  message: 'We need a Hyvä migration for our Magento 2.4 store before Q2.',
  consent: 'on',
};

describe('validateLead', () => {
  it('accepts a complete enquiry and normalises fields', () => {
    const { valid, data } = validateLead(good);
    expect(valid).toBe(true);
    expect(data.email).toBe('ada@example.com');
    expect(data.website).toBe('https://shop.example.com');
  });

  it.each([
    ['name', { name: 'A' }],
    ['email', { email: 'not-an-email' }],
    ['email', { email: 'a@b.com\r\nBcc: victim@evil.com' }],
    ['message', { message: 'too short' }],
    ['consent', { consent: undefined }],
    ['website', { website: 'javascript:alert(1)' }],
  ])('rejects a bad %s', (field, override) => {
    const { valid, errors } = validateLead({ ...good, ...override });
    expect(valid).toBe(false);
    expect(errors[field]).toBeTruthy();
  });

  it('blocks link-stuffed spam', () => {
    const message = 'Buy now http://a.com http://b.com http://c.com www.d.com cheap cheap cheap';
    expect(validateLead({ ...good, message }).errors.message).toMatch(/three links/);
  });

  it('strips control characters and header-injection newlines from the name', () => {
    const { data } = validateLead({ ...good, name: 'Eve\r\nBcc: x@y.z\u0000' });
    for (const ch of ['\r', '\n', '\u0000']) expect(data.name).not.toContain(ch);
  });

  it('only keeps choices that exist in the CMS lists', () => {
    const { data } = validateLead(
      { ...good, platform: '<script>', projectTypes: ['AI agents', 'evil'] },
      { platforms: ['Shopify'], projectTypes: ['AI agents'] }
    );
    expect(data.platform).toBe('');
    expect(data.projectTypes).toEqual(['AI agents']);
  });

  it('caps very long input', () => {
    const { data } = validateLead({ ...good, message: 'x'.repeat(50_000) });
    expect(data.message.length).toBe(5000);
  });
});

describe('detectBot', () => {
  const now = 1_800_000_000_000;
  it('flags the honeypot', () => expect(detectBot({ honeypot: 'x', startedAt: now - 10_000, now })).toBe('honeypot'));
  it('flags instant submissions', () => expect(detectBot({ startedAt: now - 500, now })).toBe('too-fast'));
  it('flags missing timers', () => expect(detectBot({ startedAt: 0, now })).toBe('no-timer'));
  it('flags stale forms', () => expect(detectBot({ startedAt: now - 7 * 3600_000, now })).toBe('stale'));
  it('passes a human', () => expect(detectBot({ startedAt: now - MIN_FILL_MS - 1, now })).toBeNull());
});
