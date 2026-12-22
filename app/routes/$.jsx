export async function loader() {
  throw new Response('Not found', { status: 404 });
}

export const meta = () => [{ title: 'Page not found' }, { name: 'robots', content: 'noindex' }];

export default function NotFound() {
  return null;
}

export { RouteError as ErrorBoundary } from '~/layouts/error';
