import { redirect } from 'react-router';

/** The AI readiness check is a section of the AI page now: redirect permanently and keep the query string. */
export function loader({ request }) {
  return redirect(`/ai${new URL(request.url).search}#readiness`, 301);
}
