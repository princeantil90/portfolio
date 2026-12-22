import { data } from 'react-router';
import { THEMES, themeCookie } from '~/lib/theme.server';

export async function action({ request }) {
  const formData = await request.formData();
  const theme = String(formData.get('theme'));
  if (!THEMES.includes(theme)) {
    return data({ ok: false }, { status: 400 });
  }
  const secure = new URL(request.url).protocol === 'https:';
  // The page keeps showing this choice without reloading the root data (see root shouldRevalidate).
  return data({ ok: true, theme }, { headers: { 'Set-Cookie': themeCookie(theme, secure) } });
}

export function loader() {
  throw new Response('Method not allowed', { status: 405 });
}
