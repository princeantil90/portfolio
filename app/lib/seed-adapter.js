/**
 * Converts the WordPress seed file (wordpress/pa-headless/seed/seed.json) into the exact shape
 * the pa/v1 REST API returns. It's used only as a last-resort fallback when the CMS has never
 * been reachable (local development, first deploy). In production the live CMS is the source of truth.
 *
 * Keep this in step with PA_Serialize in wordpress/pa-headless/includes/serializers.php.
 */

const strip = value =>
  String(value ?? '')
    .replace(/<[^>]*>/g, '')
    .trim();

export const lines = value =>
  String(value ?? '')
    .split(/\r\n|\r|\n/)
    .map(line => line.trim())
    .filter(Boolean);

export const rows = (value, columns = 2) =>
  lines(value).map(line => {
    const parts = line.split('|');
    const head = parts.slice(0, columns - 1).map(part => part.trim());
    const tail = parts.slice(columns - 1).join('|').trim();
    const out = [...head, tail];
    while (out.length < columns) out.push('');
    return out;
  });

export const csv = value =>
  String(value ?? '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);

const slugify = value =>
  String(value)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 200);

const byOrder = (a, b) => (a.menu_order ?? 0) - (b.menu_order ?? 0);


/** SEO fields stored in seed meta, the same keys WordPress uses (seo_title, seo_description). */
const seoFrom = (m = {}) => ({
  title: m.seo_title || '',
  description: m.seo_description || '',
  image: null,
  noindex: false,
});

export function parseQuiz(questions) {
  return rows(questions)
    .map(([question, answers]) => ({
      question,
      answers: answers
        .split(';')
        .map(answer => answer.trim().match(/^(.*)=\s*(-?\d+)$/))
        .filter(Boolean)
        .map(match => ({ label: match[1].trim(), points: Number(match[2]) })),
    }))
    .filter(item => item.question && item.answers.length);
}

export function parseSkills(value) {
  return lines(value)
    .map(line => {
      const index = line.indexOf(':');
      if (index === -1) return null;
      return { group: line.slice(0, index).trim(), items: csv(line.slice(index + 1)) };
    })
    .filter(Boolean);
}

function project(item, full = false) {
  const m = item.meta ?? {};
  const data = {
    slug: item.slug || slugify(item.title),
    title: item.title,
    summary: m.summary || item.excerpt || '',
    client: m.client_label || '',
    industry: m.industry || '',
    platform: m.platform || '',
    year: m.year || '',
    role: m.role || '',
    tech: csv(m.tech),
    results: rows(m.results).map(([value, label]) => ({ value, label })),
    device: m.device || 'laptop',
    screen: null,
    image: null,
    featured: Boolean(m.featured),
    liveUrl: m.live_url || '',
    modified: null,
  };
  if (full) {
    Object.assign(data, {
      challenge: m.challenge || '',
      solution: m.solution || '',
      content: item.content || '',
      gallery: [],
      seo: seoFrom(m),
    });
  }
  return data;
}

/** Default teaser link labels when WordPress has none. */
const PAGE_MORE = {
  services: 'All services',
  ai: 'AI solutions',
  work: 'All work',
  labs: 'All labs projects',
  about: 'More about me',
  insights: 'All insights',
  certifications: 'All certifications',
};

/**
 * Copy for the dedicated pages. Empty fields fall back to the matching homepage section copy,
 * so the pages work before WordPress has been given page-specific text.
 */
export function pagesFrom(s) {
  const fallback = {
    services: [s.services_title, s.services_intro],
    ai: [s.ai_title, s.ai_intro],
    work: [s.projects_title, s.projects_intro],
    labs: [s.labs_title, s.labs_intro],
    about: [s.about_heading, s.headline],
    insights: [s.blog_title, s.blog_intro],
    certifications: [s.certs_title, s.certs_intro],
  };
  return Object.fromEntries(
    Object.entries(fallback).map(([name, [title, intro]]) => {
      const pageTitle = s[`page_${name}_title`] || title || '';
      return [
        name,
        {
          title: pageTitle,
          intro: s[`page_${name}_intro`] || intro || '',
          seoTitle: s[`page_${name}_seo_title`] || pageTitle.replace(/\*/g, ''),
          seoDescription: s[`page_${name}_seo_description`] || '',
          moreLabel: s[`page_${name}_more`] || PAGE_MORE[name],
        },
      ];
    })
  );
}

export function seedToSite(seed) {
  const s = seed.settings ?? {};
  const list = type => [...(seed[type] ?? [])].sort(byOrder);

  return {
    identity: {
      name: s.name,
      role: s.role,
      tagline: s.logo_tagline || '',
      headline: s.headline,
      disciplines: lines(s.disciplines),
      location: s.location,
      availability: s.availability,
      email: s.email,
      phone: s.phone,
      whatsapp: String(s.whatsapp ?? '').replace(/\D/g, ''),
      avatar: null,
      resumeUrl: s.resume_url || '',
    },
    hero: {
      eyebrow: s.hero_eyebrow,
      story: rows(s.hero_story, 4).map(([big, small, caption, logos]) => ({
        big,
        small,
        caption,
        logos: csv(logos),
      })),
      title: s.hero_title,
      subtitle: s.hero_subtitle,
      primary: { label: s.hero_primary_label, url: s.hero_primary_url },
      secondary: { label: s.hero_secondary_label, url: s.hero_secondary_url },
    },
    stats: rows(s.stats).map(([value, label]) => ({ value, label })),
    about: { heading: s.about_heading, body: s.about_body },
    pages: pagesFrom(s),
    skills: parseSkills(s.skills),
    process: rows(s.process).map(([title, body]) => ({ title, body })),
    promises: rows(s.promises).map(([title, body]) => ({ title, body })),
    sections: {
      servicesTitle: s.services_title,
      servicesIntro: s.services_intro,
      aiTitle: s.ai_title,
      aiIntro: s.ai_intro,
      projectsTitle: s.projects_title,
      projectsIntro: s.projects_intro,
      clientsTitle: s.clients_title,
      clientsIntro: s.clients_intro,
      labsTitle: s.labs_title,
      labsIntro: s.labs_intro,
      processTitle: s.process_title,
      promisesTitle: s.promises_title,
      experienceTitle: s.experience_title,
      certsTitle: s.certs_title,
      certsIntro: s.certs_intro,
      linkedinTitle: s.linkedin_title,
      linkedinIntro: s.linkedin_intro,
      testimonialsTitle: s.testimonials_title,
      faqTitle: s.faq_title,
      blogTitle: s.blog_title,
      blogIntro: s.blog_intro,
      ctaTitle: s.cta_title,
      ctaBody: s.cta_body,
      notFoundTitle: s.not_found_title,
      notFoundBody: s.not_found_body,
    },
    nav: rows(s.nav).map(([label, href]) => ({ label, href })),
    company: {
      name: s.company_name,
      founded: s.company_founded,
      url: s.company_url,
      tagline: s.company_tagline,
      body: s.company_body,
      services: lines(s.company_services),
      logo: null,
      cta: s.company_cta,
    },
    leads: {
      bookingUrl: s.booking_url || '',
      responseTime: s.response_time,
      title: s.contact_title,
      intro: s.contact_intro,
      platforms: lines(s.platforms),
      projectTypes: lines(s.project_types),
      budgets: lines(s.budgets),
      timelines: lines(s.timelines),
      successTitle: s.lead_success_title,
      successBody: s.lead_success_body,
    },
    quiz: {
      title: s.quiz_title,
      intro: s.quiz_intro,
      questions: parseQuiz(s.quiz_questions),
      results: rows(s.quiz_results, 3).map(([min, title, body]) => ({
        min: Number(min) || 0,
        title,
        body,
      })),
    },
    seo: {
      siteUrl: String(s.site_url ?? '').replace(/\/+$/, ''),
      siteTitle: s.site_title,
      description: s.default_description,
      keywords: lines(s.keywords),
      ogImage: null,
      googleVerification: s.google_verification || '',
      bingVerification: s.bing_verification || '',
      metaVerification: s.meta_domain_verification || '',
      xHandle: s.x_handle || '',
      llms: s.llms_txt || '',
    },
    social: rows(s.social).map(([label, url]) => ({ label, url })),
    local: {
      gbpUrl: s.gbp_url || '',
      reviewUrl: s.gbp_review_url || '',
      locality: s.address_locality,
      region: s.address_region,
      country: s.address_country,
      postalCode: s.postal_code,
      latitude: s.latitude,
      longitude: s.longitude,
      areaServed: lines(s.area_served),
    },
    tracking: {
      ga4: s.ga4_id || '',
      gtm: s.gtm_id || '',
      clarity: s.clarity_id || '',
      linkedin: s.linkedin_partner_id || '',
      linkedinConversion: s.linkedin_conversion_id || '',
      metaPixel: s.meta_pixel_id || '',
      consentText: s.consent_text,
    },
    services: list('pa_service').map(({ title, meta: m = {} }) => ({
      title,
      icon: m.icon || 'cart',
      summary: m.summary || '',
      deliverables: lines(m.deliverables),
      priceFrom: m.price_from || '',
      cta: m.cta_label || '',
    })),
    aiSolutions: list('pa_ai_solution').map(({ title, meta: m = {} }) => ({
      title,
      icon: m.icon || 'sparkle',
      summary: m.summary || '',
      outcomes: lines(m.outcomes),
      steps: lines(m.how),
      platforms: csv(m.platforms),
    })),
    projects: list('pa_project').map(item => project(item)),
    clients: list('pa_client').map(({ title, screenshot_file: file, meta: m = {} }) => {
      const key = file ? file.replace(/^clients\//, '').replace(/-2880\.webp$/, '') : '';
      return {
        name: title,
        url: m.url || '',
        industry: m.industry || '',
        summary: m.summary || '',
        work: m.work || '',
        platform: m.platform || '',
        market: m.market || '',
        accent: /^#[0-9a-f]{3,8}$/i.test(m.accent || '') ? m.accent : '',
        featured: Boolean(m.featured),
        screenshot: key
          ? {
              url: `/showcase/${key}-2880.webp`,
              width: 2880,
              height: 1800,
              alt: `${title} storefront`,
              srcset: [
                { url: `/showcase/${key}-720.webp`, width: 720 },
                { url: `/showcase/${key}-1440.webp`, width: 1440 },
                { url: `/showcase/${key}-2880.webp`, width: 2880 },
              ],
              placeholder: `/showcase/${key}-32.webp`,
            }
          : null,
      };
    }),
    labs: list('pa_lab').map(({ title, meta: m = {} }) => ({
      title,
      icon: m.icon || 'code',
      tagline: m.tagline || '',
      summary: m.summary || '',
      status: m.status || 'building',
      kind: m.kind || '',
      features: lines(m.features),
      stack: csv(m.stack),
      repoUrl: m.repo_url || '',
      demoUrl: m.demo_url || '',
    })),
    experience: list('pa_experience').map(({ title, meta: m = {} }) => ({
      title,
      company: m.company || '',
      companyUrl: m.company_url || '',
      location: m.location || '',
      type: m.employment_type || '',
      start: m.start || '',
      end: m.end || '',
      highlights: lines(m.highlights),
    })),
    certifications: list('pa_certification').map(({ title, meta: m = {} }) => ({
      title,
      issuer: m.issuer || 'Other',
      issued: m.issued || '',
      expires: m.expires || '',
      url: m.credential_url || '',
      badge: null,
    })),
    linkedinPosts: list('pa_linkedin_post')
      .map(({ title, meta: m = {} }) => ({
        title,
        url: m.url || '',
        date: m.posted || '',
        excerpt: m.excerpt || '',
        tags: csv(m.tags),
      }))
      .filter(post => post.url)
      .sort((x, y) => y.date.localeCompare(x.date)),
    testimonials: list('pa_testimonial').map(({ title, content, meta: m = {} }) => ({
      quote: strip(content),
      author: m.author || title,
      role: m.author_role || '',
      relationship: m.relationship || '',
      date: m.date || '',
      rating: Math.max(0, Math.min(5, Number(m.rating) || 0)),
      url: m.source_url || '',
      image: null,
    })),
    faqs: list('pa_faq').map(({ title, content }) => ({
      question: title,
      answer: strip(content),
    })),
    posts: seedPostIndex(seed).slice(0, 3),
    generatedAt: null,
  };
}

const postSummary = item => ({
  slug: item.slug || slugify(item.title),
  title: item.title,
  excerpt: item.excerpt || strip(item.content).slice(0, 200),
  date: item.date || null,
  modified: item.date || null,
  image: null,
  readingTime: Math.max(1, Math.ceil(strip(item.content).split(/\s+/).length / 230)),
  categories: (item.categories ?? []).map(name => ({ name, slug: slugify(name) })),
  featured: Boolean(item.featured),
});

const sortedPosts = seed => [...(seed.post ?? [])].sort((a, b) => String(b.date).localeCompare(String(a.date)));

export const seedPostIndex = seed => sortedPosts(seed).map(postSummary);

export function seedPost(seed, slug) {
  const posts = sortedPosts(seed);
  const item = posts.find(entry => (entry.slug || slugify(entry.title)) === slug);
  if (!item) return null;
  const summary = postSummary(item);
  const category = summary.categories[0]?.slug;
  const related = posts
    .filter(entry => entry !== item)
    .map(postSummary)
    .sort((a, b) => Number(b.categories.some(c => c.slug === category)) - Number(a.categories.some(c => c.slug === category)))
    .slice(0, 2);
  return {
    ...summary,
    content: item.content,
    seo: seoFrom(item.meta),
    related,
  };
}

export function seedProject(seed, slug) {
  const item = (seed.pa_project ?? []).find(
    entry => (entry.slug || slugify(entry.title)) === slug
  );
  return item ? project(item, true) : null;
}

export function seedPage(seed, slug) {
  const item = (seed.page ?? []).find(entry => (entry.slug || slugify(entry.title)) === slug);
  if (!item) return null;
  return {
    slug,
    title: item.title,
    content: item.content,
    modified: null,
    seo: seoFrom(item.meta),
  };
}

export function seedSitemap(seed) {
  return {
    projects: (seed.pa_project ?? []).map(entry => ({
      slug: entry.slug || slugify(entry.title),
      modified: null,
    })),
    posts: seedPostIndex(seed).map(({ slug, modified }) => ({ slug, modified })),
    pages: (seed.page ?? []).map(entry => ({
      slug: entry.slug || slugify(entry.title),
      modified: null,
    })),
  };
}

export { slugify };
