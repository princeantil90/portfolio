/** Shared helpers for machine-readable routes (sitemap, RSS, robots, llms.txt). */

export const xmlEscape = value =>
  String(value ?? '').replace(/[<>&'"]/g, ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[ch]);

export function originOf(site, request) {
  return site?.seo?.siteUrl || new URL(request.url).origin;
}

export function textResponse(body, type, maxAge = 3600) {
  return new Response(body, {
    headers: {
      'Content-Type': `${type}; charset=utf-8`,
      'Cache-Control': `public, max-age=${maxAge}, s-maxage=${maxAge}`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
