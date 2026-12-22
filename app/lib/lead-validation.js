/**
 * Lead form validation shared by the browser (instant feedback) and the server (authoritative).
 */

export const LIMITS = {
  name: 120,
  email: 254,
  company: 160,
  website: 300,
  message: 5000,
  short: 120,
};

export const MIN_MESSAGE = 20;
// Humans need a few seconds to read and fill the form; bots post instantly.
export const MIN_FILL_MS = 3000;
export const MAX_FILL_MS = 1000 * 60 * 60 * 6;

const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;
const URLISH = /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(:\d{2,5})?(\/[^\s]*)?$/i;
// Excessive links are the most reliable spam signal on contact forms.
const LINK = /https?:\/\/|www\./gi;

const clean = (value, max) =>
  String(value ?? '')
    // Strip ASCII control characters (keeps tab, newline and carriage return).
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max);

export function normaliseWebsite(value) {
  const v = clean(value, LIMITS.website);
  if (!v) return '';
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

/**
 * @param {Record<string, unknown>} input   Raw values (strings / string arrays).
 * @param {{ platforms?: string[], projectTypes?: string[], budgets?: string[], timelines?: string[] }} choices
 */
export function validateLead(input, choices = {}) {
  const errors = {};
  const pick = (value, allowed) =>
    allowed?.length && !allowed.includes(value) ? '' : clean(value, LIMITS.short);

  const data = {
    name: clean(input.name, LIMITS.name).replace(/[\r\n]+/g, ' '),
    email: clean(input.email, LIMITS.email).toLowerCase(),
    company: clean(input.company, LIMITS.company),
    website: normaliseWebsite(input.website),
    platform: pick(input.platform, choices.platforms),
    budget: pick(input.budget, choices.budgets),
    timeline: pick(input.timeline, choices.timelines),
    projectTypes: (Array.isArray(input.projectTypes) ? input.projectTypes : [input.projectTypes])
      .filter(Boolean)
      .map(value => pick(value, choices.projectTypes))
      .filter(Boolean)
      .slice(0, 10),
    message: clean(input.message, LIMITS.message),
    consent: input.consent === true || input.consent === 'on' || input.consent === 'true',
  };

  if (!data.name || data.name.length < 2) errors.name = 'Please tell me your name.';
  if (!EMAIL.test(data.email)) errors.email = 'Please enter a valid email address.';
  if (data.website && !URLISH.test(data.website)) {
    errors.website = 'Please enter a valid store URL, like yourstore.com.';
  }
  if (data.message.length < MIN_MESSAGE) {
    errors.message = `Please share a bit more detail (at least ${MIN_MESSAGE} characters).`;
  } else if ((data.message.match(LINK) || []).length > 3) {
    errors.message = 'Please include no more than three links.';
  }
  if (!data.consent) errors.consent = 'Please agree so I can reply to you.';

  return { data, errors, valid: Object.keys(errors).length === 0 };
}

/**
 * Bot heuristics that run in addition to Turnstile. Returns a reason string when the
 * submission looks automated, or null when it looks human.
 */
export function detectBot({ honeypot, startedAt, now = Date.now() }) {
  if (honeypot) return 'honeypot';
  const started = Number(startedAt);
  if (!Number.isFinite(started) || started <= 0) return 'no-timer';
  const elapsed = now - started;
  if (elapsed < MIN_FILL_MS) return 'too-fast';
  if (elapsed > MAX_FILL_MS) return 'stale';
  return null;
}
