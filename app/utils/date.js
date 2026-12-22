// Fixed locale and time zone so server and browser render identical text (no hydration mismatch).
const LOCALE = 'en-US';

export function formatDate(date, options = { year: 'numeric', month: 'long', day: 'numeric' }) {
  const value = new Date(date);
  if (Number.isNaN(value.getTime())) return '';
  return value.toLocaleDateString(LOCALE, { ...options, timeZone: 'UTC' });
}

export const formatShortDate = date =>
  formatDate(date, { year: 'numeric', month: 'short', day: 'numeric' });

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2020-10" → "Oct 2020", "2020" → "2020". */
export function formatMonth(value) {
  const match = /^(\d{4})(?:-(\d{2}))?$/.exec(String(value ?? ''));
  if (!match) return '';
  const month = match[2] ? MONTHS[Number(match[2]) - 1] : '';
  return month ? `${month} ${match[1]}` : match[1];
}
