/**
 * Bundled 4K cover photos for articles that have no featured image in WordPress.
 * Files live in public/covers. Photos are from Unsplash (free licence, no attribution required):
 *   agentic-ai     Homa Appliances    https://unsplash.com/photos/nGhInlMrSWs
 *   hyva-vs-luma   Julian Hochgesang  https://unsplash.com/photos/3-y9vq8uoxk
 *   replatforming  Venti Views        https://unsplash.com/photos/1cqIcrWFQBI
 *   security-updates  Yuri Krupenin    https://unsplash.com/photos/AUbjIL-Ku5Q
 *   slow-magento      Jay R            https://unsplash.com/photos/CZYX4Ma7r0M
 *   stencil-catalyst  Bernard Hermant  https://unsplash.com/photos/CqIXtyyrNVg
 *   project-brief     Brands&People    https://unsplash.com/photos/Ax8IA8GAjVg
 */
const COVERS = new Map([
  ['agentic-ai-ecommerce-where-it-pays-off', 'agentic-ai'],
  ['hyva-vs-luma-migration-worth-it', 'hyva-vs-luma'],
  ['replatforming-without-losing-seo-checklist', 'replatforming'],
  ['adobe-commerce-monthly-security-updates-2027', 'security-updates'],
  ['slow-magento-store-what-to-check-first', 'slow-magento'],
  ['bigcommerce-stencil-or-catalyst', 'stencil-catalyst'],
  ['how-to-brief-an-ecommerce-developer', 'project-brief'],
]);

const WIDTHS = [640, 1280, 1920, 2560, 3840];

/** The post's own image, else its bundled cover, else null. */
export function coverFor(post) {
  if (post.image) return post.image;
  const name = COVERS.get(post.slug);
  if (!name) return null;
  return {
    url: `/covers/${name}-3840.webp`,
    width: 3840,
    height: 2160,
    alt: '',
    srcset: WIDTHS.map(width => ({ url: `/covers/${name}-${width}.webp`, width })),
    placeholder: `/covers/${name}-32.webp`,
  };
}
