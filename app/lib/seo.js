/**
 * Meta tags and schema.org JSON-LD, all driven by CMS data.
 */

export const truncate = (text, max = 160) => {
  const value = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (value.length <= max) return value;
  const cut = value.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max * 0.6))}…`;
};

export function absoluteUrl(site, path = '/') {
  const base = site?.seo?.siteUrl || '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Largest srcset entry that is ≤ 1600px, ideal for social cards. */
export function shareImageUrl(image) {
  if (!image) return null;
  const candidates = [...(image.srcset ?? [])].sort((a, b) => a.width - b.width);
  const pick = candidates.filter(c => c.width <= 1600).pop() ?? candidates[0];
  return pick?.url ?? image.url ?? null;
}

/**
 * @param {object} options
 * @param {object} options.site      CMS site payload (from the root loader)
 * @param {string} [options.title]   Page title; omit for the homepage title
 * @param {string} [options.description]
 * @param {string} [options.path]    Path for canonical/og:url
 * @param {object} [options.image]   CMS image object
 * @param {string} [options.type]    og:type
 * @param {boolean} [options.noindex]
 */
export function buildMeta({ site, title, description, path = '/', image, type = 'website', noindex }) {
  if (!site) return [{ title: 'Prince Antil' }];
  const name = site.identity?.name || '';
  // Search results show about 60 characters: drop the name suffix rather than have the title cut off.
  const suffixed = title ? `${title} | ${name}` : '';
  const fullTitle = title ? (suffixed.length <= 60 ? suffixed : title) : site.seo?.siteTitle || name;
  const desc = truncate(description || site.seo?.description || site.identity?.headline);
  const url = absoluteUrl(site, path);
  const ogImage = shareImageUrl(image) || shareImageUrl(site.seo?.ogImage) || absoluteUrl(site, '/og.png');

  const tags = [
    { title: fullTitle },
    { name: 'description', content: desc },
    { name: 'author', content: name },
    { tagName: 'link', rel: 'canonical', href: url },
    { property: 'og:type', content: type },
    { property: 'og:site_name', content: name },
    { property: 'og:title', content: fullTitle },
    { property: 'og:description', content: desc },
    { property: 'og:url', content: url },
    { property: 'og:image', content: ogImage },
    { property: 'og:image:alt', content: fullTitle },
    { property: 'og:locale', content: 'en_US' },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: fullTitle },
    { name: 'twitter:description', content: desc },
    { name: 'twitter:image', content: ogImage },
  ];
  if (site.seo?.xHandle) {
    const handle = site.seo.xHandle.startsWith('@') ? site.seo.xHandle : `@${site.seo.xHandle}`;
    tags.push({ name: 'twitter:creator', content: handle }, { name: 'twitter:site', content: handle });
  }
  tags.push({
    name: 'robots',
    content: noindex
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
  });
  return tags;
}

/** Find the root loader's site data from a meta function's `matches`. */
export const siteFromMatches = matches => matches?.find(match => match.id === 'root')?.data?.site;

const sameAs = site =>
  [...(site.social ?? []).map(s => s.url), site.local?.gbpUrl].filter(url => /^https:\/\//.test(url || ''));

export function personSchema(site) {
  const base = site.seo.siteUrl;
  return {
    '@type': 'Person',
    '@id': `${base}/#person`,
    name: site.identity.name,
    jobTitle: site.identity.role,
    description: site.identity.headline,
    url: `${base}/`,
    email: site.identity.email ? `mailto:${site.identity.email}` : undefined,
    image: shareImageUrl(site.identity.avatar) || undefined,
    address: {
      '@type': 'PostalAddress',
      addressLocality: site.local.locality,
      addressRegion: site.local.region,
      addressCountry: site.local.country,
    },
    knowsAbout: site.seo.keywords,
    hasCredential: (site.certifications ?? []).map(cert => ({
      '@type': 'EducationalOccupationalCredential',
      name: cert.title,
      credentialCategory: 'certification',
      recognizedBy: { '@type': 'Organization', name: cert.issuer },
    })),
    worksFor: site.company?.name
      ? { '@id': `${base}/#company` }
      : undefined,
    founder: undefined,
    sameAs: sameAs(site),
  };
}

export function companySchema(site) {
  if (!site.company?.name) return null;
  return {
    '@type': 'Organization',
    '@id': `${site.seo.siteUrl}/#company`,
    name: site.company.name,
    url: site.company.url || undefined,
    foundingDate: site.company.founded || undefined,
    description: site.company.tagline || undefined,
    founder: { '@id': `${site.seo.siteUrl}/#person` },
    logo: shareImageUrl(site.company.logo) || undefined,
  };
}

/** ProfessionalService ties the person to Google Business Profile style local signals. */
export function serviceSchema(site) {
  const base = site.seo.siteUrl;
  const geo =
    site.local.latitude && site.local.longitude
      ? { '@type': 'GeoCoordinates', latitude: site.local.latitude, longitude: site.local.longitude }
      : undefined;
  return {
    '@type': 'ProfessionalService',
    '@id': `${base}/#service`,
    name: `${site.identity.name} · ${site.identity.role}`,
    url: `${base}/`,
    description: site.seo.description,
    image: shareImageUrl(site.identity.avatar) || shareImageUrl(site.seo.ogImage) || `${base}/og.png`,
    email: site.identity.email || undefined,
    telephone: site.identity.phone || undefined,
    priceRange: '$$',
    address: {
      '@type': 'PostalAddress',
      addressLocality: site.local.locality,
      addressRegion: site.local.region,
      postalCode: site.local.postalCode || undefined,
      addressCountry: site.local.country,
    },
    geo,
    areaServed: (site.local.areaServed ?? []).map(name => ({ '@type': 'Place', name })),
    founder: { '@id': `${base}/#person` },
    hasMap: site.local.gbpUrl || undefined,
    sameAs: sameAs(site),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'eCommerce & AI services',
      itemListElement: [...(site.services ?? []), ...(site.aiSolutions ?? [])].map(service => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: service.title, description: service.summary },
      })),
    },
  };
}

export function websiteSchema(site) {
  return {
    '@type': 'WebSite',
    '@id': `${site.seo.siteUrl}/#website`,
    url: `${site.seo.siteUrl}/`,
    name: site.identity.name,
    description: site.seo.description,
    publisher: { '@id': `${site.seo.siteUrl}/#person` },
    inLanguage: 'en',
  };
}

export function faqSchema(faqs) {
  if (!faqs?.length) return null;
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map(faq => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };
}

export function breadcrumbSchema(site, items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(site, item.path),
    })),
  };
}

export function articleSchema(site, post, path) {
  return {
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.seo?.description || post.excerpt,
    datePublished: post.date,
    dateModified: post.modified || post.date,
    image: shareImageUrl(post.image) || undefined,
    author: { '@id': `${site.seo.siteUrl}/#person` },
    publisher: { '@id': `${site.seo.siteUrl}/#person` },
    mainEntityOfPage: absoluteUrl(site, path),
  };
}

export function projectSchema(site, project, path) {
  return {
    '@type': 'CreativeWork',
    name: project.title,
    description: project.summary,
    about: project.industry || undefined,
    keywords: project.tech?.join(', ') || undefined,
    image: shareImageUrl(project.image) || undefined,
    creator: { '@id': `${site.seo.siteUrl}/#person` },
    url: absoluteUrl(site, path),
  };
}

/** A plain page: its WebPage (or subtype) node plus Home › page breadcrumbs. */
export function simplePageSchema(site, { type = 'WebPage', name, description, path }) {
  return graph(
    {
      '@type': type,
      name,
      description: description || undefined,
      url: absoluteUrl(site, path),
      isPartOf: { '@id': `${site.seo.siteUrl}/#website` },
      about: { '@id': `${site.seo.siteUrl}/#person` },
    },
    breadcrumbSchema(site, [
      { name: 'Home', path: '/' },
      { name, path },
    ])
  );
}

/** Wrap one or more schema nodes in a @graph, dropping nulls. */
export function graph(...nodes) {
  return { '@context': 'https://schema.org', '@graph': nodes.filter(Boolean) };
}

/** JSON for embedding in <script type="application/ld+json">, safe against </script> injection. */
export function serializeJsonLd(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
