import { redirect } from 'react-router';

/** Old /articles URLs moved to /insights: redirect permanently and keep the query string. */
export function loader({ request, params }) {
  const { search } = new URL(request.url);
  const path = params.slug ? `/insights/${encodeURIComponent(params.slug)}` : '/insights';
  return redirect(`${path}${search}`, 301);
}
