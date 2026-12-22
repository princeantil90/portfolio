export const THEMES = ['dark', 'light', 'system'];
export const THEME_COOKIE = 'theme';

/** Read the theme preference cookie. Anything unexpected falls back to the OS setting. */
export function readTheme(request) {
  const cookie = request.headers.get('Cookie') || '';
  const match = cookie.match(/(?:^|;\s*)theme=([a-z]+)/);
  const value = match?.[1];
  return THEMES.includes(value) ? value : 'system';
}

export function themeCookie(theme, secure = true) {
  return [
    `${THEME_COOKIE}=${theme}`,
    'Path=/',
    'Max-Age=31536000',
    'SameSite=Lax',
    'HttpOnly',
    secure ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}
