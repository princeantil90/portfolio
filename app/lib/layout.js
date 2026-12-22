/**
 * The subset of CMS data every page needs (nav, footer, SEO defaults, tracking).
 * Keeping it small keeps every HTML response small.
 */
export function pickLayout(site) {
  return {
    identity: {
      name: site.identity.name,
      role: site.identity.role,
      tagline: site.identity.tagline,
      headline: site.identity.headline,
      email: site.identity.email,
      phone: site.identity.phone,
      whatsapp: site.identity.whatsapp,
      location: site.identity.location,
      availability: site.identity.availability,
    },
    nav: site.nav,
    // Shown beside menu links, e.g. "Projects (10)".
    counts: { '/work': site.clients?.length ?? 0, '/services': site.services?.length ?? 0 },
    social: site.social,
    company: { name: site.company.name, url: site.company.url, tagline: site.company.tagline },
    leads: { bookingUrl: site.leads.bookingUrl, responseTime: site.leads.responseTime },
    seo: site.seo,
    local: { gbpUrl: site.local.gbpUrl, reviewUrl: site.local.reviewUrl },
    tracking: site.tracking,
    sections: {
      footerText: site.sections.footerText,
      notFoundTitle: site.sections.notFoundTitle,
      notFoundBody: site.sections.notFoundBody,
    },
  };
}
