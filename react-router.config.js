/** @type {import('@react-router/dev/config').Config} */
export default {
  appDirectory: 'app',
  ssr: true,
  // The site has ~40 routes, so the whole route manifest ships with the page. The default ("lazy")
  // fetches /__manifest from JavaScript during hydration; lab tools then count all hydration work
  // as part of LCP, and visitors pay an extra request before links are ready.
  routeDiscovery: { mode: 'initial' },
};
