import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Button } from '~/components/button';
import { Heading } from '~/components/heading';
import { Icon } from '~/components/icon';
import { PostCard } from '~/components/post-card';
import { Image } from '~/components/image';
import { Reveal } from '~/components/reveal';
import { Section } from '~/components/section';
import { Text } from '~/components/text';
import { VisuallyHidden } from '~/components/visually-hidden';
import { formatMonth, formatShortDate } from '~/utils/date';
import { imageProps } from '~/lib/image';
import { RichTitle } from '~/lib/rich-text';
import { familyOf, filterOptions, industriesOf } from '~/lib/work-filters';
import { BRAND_ICONS } from './brand-icons';
import { FeaturedProject } from './featured-project';
import { RecommendationCarousel, isLinkedIn } from './recommendations';
import styles from './sections.module.css';

/**
 * Section title. When there is supporting copy, it sits in a second column beside the title on
 * wide screens (title left, intro and link right) and stacks under it on small ones.
 */
export function SectionHeader({
  id,
  eyebrow,
  title,
  intro,
  align = 'start',
  headingLevel = 2,
  split = true,
  more,
  children,
}) {
  const aside = (
    <>
      {intro && (
        <Text as="p" size="l" className={styles.intro}>
          {intro}
        </Text>
      )}
      {children}
      {more?.href && (
        <Button secondary href={more.href} iconEnd="arrow-right" iconHoverShift>
          {more.label}
        </Button>
      )}
    </>
  );
  const isSplit = split && align === 'start' && Boolean(intro || children || more?.href);
  return (
    <Reveal className={styles.header} data-align={align} data-split={isSplit || undefined}>
      <div className={styles.headerMain}>
        {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
        <Heading
          level={2}
          as={headingLevel === 1 ? 'h1' : 'h2'}
          id={id}
          className={styles.title}
        >
          <RichTitle text={title} />
        </Heading>
      </div>
      {isSplit ? <div className={styles.headerAside}>{aside}</div> : aside}
    </Reveal>
  );
}

/** "See more" link shown under a section in teaser mode. */
function More({ more }) {
  if (!more?.href) return null;
  return (
    <div className={styles.center}>
      <Button secondary href={more.href} iconEnd="arrow-right" iconHoverShift>
        {more.label}
      </Button>
    </div>
  );
}

/* ---------------------------------------------------------------- Services */

export function Services({ site, tone, limit, more, headingLevel }) {
  // As the page lead (title is the h1), inner headings move up a level so none is skipped.
  const Sub = headingLevel === 1 ? 'h2' : 'h3';
  if (!site.services?.length) return null;
  const services = limit ? site.services.slice(0, limit) : site.services;
  return (
    <Section
      as="section"
      tone={tone}
      data-lead={headingLevel === 1 || undefined}
      id="services"
      aria-labelledby="services-title"
    >
      <SectionHeader
        id="services-title"
        headingLevel={headingLevel}
        eyebrow="Services"
        title={site.sections.servicesTitle}
        intro={site.sections.servicesIntro}
      />
      <div className={styles.serviceGrid} data-teaser={Boolean(limit) || undefined}>
        {services.map((service, index) => (
          <Reveal
            as="article"
            key={service.title}
            className={styles.card}
            delay={(index % 3) * 4}
          >
            <span className={styles.cardIcon}>
              <Icon icon={service.icon} />
            </span>
            <Heading level={4} as={Sub} className={styles.cardTitle}>
              {service.title}
            </Heading>
            <Text as="p" className={styles.cardText}>
              {service.summary}
            </Text>
            {!limit && service.deliverables?.length > 0 && (
              <ul className={styles.checks}>
                {service.deliverables.map(item => (
                  <li key={item}>
                    <Icon icon="check" size={18} /> {item}
                  </li>
                ))}
              </ul>
            )}
            <div className={styles.cardFooter}>
              {service.priceFrom && (
                <span className={styles.price}>{service.priceFrom}</span>
              )}
              <RouterLink
                to={`/contact?type=${encodeURIComponent(service.title)}`}
                className={styles.cardLink}
                data-track="cta_service"
              >
                {service.cta || 'Discuss this'} <Icon icon="arrow-right" size={18} />
              </RouterLink>
            </div>
          </Reveal>
        ))}
      </div>
      <More more={more} />
    </Section>
  );
}

/* ---------------------------------------------------------------- AI */

export function AiSolutions({ site, tone, limit, more, headingLevel }) {
  // As the page lead (title is the h1), inner headings move up a level so none is skipped.
  const Sub = headingLevel === 1 ? 'h2' : 'h3';
  if (!site.aiSolutions?.length) return null;
  const solutions = limit ? site.aiSolutions.slice(0, limit) : site.aiSolutions;
  return (
    <Section
      as="section"
      id="ai"
      tone={tone}
      data-lead={headingLevel === 1 || undefined}
      aria-labelledby="ai-title"
    >
      <SectionHeader
        id="ai-title"
        headingLevel={headingLevel}
        eyebrow="AI for eCommerce · built with Claude"
        title={site.sections.aiTitle}
        intro={site.sections.aiIntro}
      >
        <div className={styles.headerActions}>
          <Button href="#readiness" icon="sparkle" data-track="cta_ai_quiz">
            Take the 60-second AI readiness check
          </Button>
          <Button
            ghost
            href="/contact?type=AI%20agents%20%26%20automation"
            data-track="cta_ai_contact"
          >
            Talk about an AI project
          </Button>
        </div>
      </SectionHeader>

      <div className={styles.aiGrid}>
        {solutions.map((solution, index) => (
          <Reveal
            as="article"
            key={solution.title}
            className={styles.aiCard}
            delay={(index % 2) * 4}
          >
            <div className={styles.aiCardHead}>
              <span className={styles.cardIcon} data-accent>
                <Icon icon={solution.icon} />
              </span>
              <div>
                <Heading level={4} as={Sub} className={styles.cardTitle}>
                  {solution.title}
                </Heading>
                {solution.platforms?.length > 0 && (
                  <p className={styles.platforms}>{solution.platforms.join(' · ')}</p>
                )}
              </div>
            </div>
            <Text as="p" className={styles.cardText}>
              {solution.summary}
            </Text>

            {!limit && solution.steps?.length > 0 && (
              <ol className={styles.flow} aria-label="How the agent works">
                {solution.steps.map((step, stepIndex) => (
                  <li key={step} style={{ '--step': stepIndex }}>
                    <span className={styles.flowDot} aria-hidden />
                    {step}
                  </li>
                ))}
              </ol>
            )}

            {solution.outcomes?.length > 0 && (
              <ul className={styles.outcomes}>
                {solution.outcomes.map(outcome => (
                  <li key={outcome}>{outcome}</li>
                ))}
              </ul>
            )}
          </Reveal>
        ))}
      </div>
      <More more={more} />
    </Section>
  );
}

/* ---------------------------------------------------------------- Work */

export function Work({ site, tone, more, moreLimit, headingLevel, filters = false }) {
  // As the page lead (title is the h1), inner headings move up a level so none is skipped.
  const Sub = headingLevel === 1 ? 'h2' : 'h3';
  const all = site.projects ?? [];
  const [family, setFamily] = useState('all');
  if (!all.length) return null;
  const options = filters ? filterOptions(all) : [];
  const projects = family === 'all' ? all : all.filter(p => familyOf(p.platform) === family);
  const industries = industriesOf(site);
  const featured = projects.filter(p => p.featured);
  const lead = featured.length ? featured : projects.slice(0, 3);
  const rest = projects.filter(p => !lead.includes(p)).slice(0, moreLimit);

  return (
    <Section
      as="section"
      tone={tone}
      data-lead={headingLevel === 1 || undefined}
      id="work"
      aria-labelledby="work-title"
    >
      <SectionHeader
        id="work-title"
        headingLevel={headingLevel}
        eyebrow="Case studies"
        title={site.sections.projectsTitle}
        intro={site.sections.projectsIntro}
        more={more}
      />
      {options.length > 2 && (
        <div className={styles.filters}>
          <div role="group" aria-label="Filter case studies by platform" className={styles.filterGroup}>
            {options.map(option => (
              <button
                key={option.id}
                type="button"
                aria-pressed={family === option.id}
                className={styles.filter}
                onClick={() => setFamily(option.id)}
              >
                {`${option.label} `}
                <span className={styles.filterCount}>{option.count}</span>
              </button>
            ))}
          </div>
          <p className={styles.srOnly} aria-live="polite">
            {family === 'all'
              ? ''
              : `Showing ${projects.length} case ${projects.length === 1 ? 'study' : 'studies'}`}
          </p>
        </div>
      )}
      <div className={styles.featuredList}>
        {lead.map((project, index) => (
          <FeaturedProject
            key={project.slug}
            project={project}
            index={index}
            headingAs={Sub}
          />
        ))}
      </div>
      {rest.length > 0 && (
        <div className={styles.moreGrid} data-row={rest.length === 3 || undefined}>
          {rest.map((project, index) => (
            <Reveal key={project.slug} delay={(index % 3) * 4}>
              <RouterLink
                to={`/projects/${project.slug}`}
                prefetch="intent"
                className={styles.moreCard}
              >
                <span className={styles.moreMeta}>
                  {project.platform}
                  {project.year && ` · ${project.year}`}
                </span>
                <span className={styles.moreTitle}>{project.title}</span>
                <span className={styles.moreSummary}>{project.summary}</span>
                <span className={styles.cardLink}>
                  Read case study <Icon icon="arrow-right" size={18} />
                </span>
              </RouterLink>
            </Reveal>
          ))}
        </div>
      )}
      {industries.length > 0 && (
        <div className={styles.industries}>
          <Sub className={styles.industriesTitle}>Industries I’ve built for</Sub>
          <ul className={styles.industryList}>
            {industries.map(name => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}

/* ---------------------------------------------------------------- Promises */

export function Promises({ site, tone }) {
  if (!site.promises?.length) return null;
  return (
    <Section
      as="section"
      tone={tone}
      id="why"
      aria-labelledby="why-title"
    >
      <div className={styles.faqLayout}>
        <SectionHeader
          split={false}
          id="why-title"
          eyebrow="What you can count on"
          title={site.sections.promisesTitle || 'Why work with me'}
        >
          <Button href="/contact" iconEnd="arrow-right" iconHoverShift data-track="cta_promises">
            Start a project
          </Button>
        </SectionHeader>
        <ul className={styles.promises}>
          {site.promises.map((promise, index) => (
            <Reveal as="li" key={promise.title} className={styles.promise} delay={index * 3}>
              <span className={styles.promiseIcon} data-hue={(index % 5) + 1} aria-hidden>
                <Icon icon="check" hue={(index % 5) + 1} size={20} />
              </span>
              <Heading level={5} as="h3" className={styles.processTitle}>
                {promise.title}
              </Heading>
              <Text as="p" size="s" className={styles.cardText}>
                {promise.body}
              </Text>
            </Reveal>
          ))}
        </ul>
      </div>
    </Section>
  );
}

/* ---------------------------------------------------------------- Process */

export function Process({ site, tone }) {
  if (!site.process?.length) return null;
  return (
    <Section
      as="section"
      tone={tone}
      id="process"
      aria-labelledby="process-title"
    >
      <SectionHeader
        id="process-title"
        eyebrow="Process"
        title={site.sections.processTitle}
      />
      <ol className={styles.process}>
        {site.process.map((step, index) => (
          <Reveal
            as="li"
            key={step.title}
            className={styles.processStep}
            delay={index * 3}
          >
            <span className={styles.processIndex}>
              {String(index + 1).padStart(2, '0')}
            </span>
            <Heading level={5} as="h3" className={styles.processTitle}>
              {step.title}
            </Heading>
            <Text as="p" size="s" className={styles.cardText}>
              {step.body}
            </Text>
          </Reveal>
        ))}
      </ol>
    </Section>
  );
}

/* ---------------------------------------------------------------- About */

/** Shown in the About card until a photo is set in WordPress. */
const portraitOf = name => ({
  url: '/portrait/about-625.webp',
  width: 625,
  height: 782,
  alt: `${name} in a navy polo shirt, smiling and looking up`,
  srcset: [420, 625].map(width => ({ url: `/portrait/about-${width}.webp`, width })),
  placeholder: '/portrait/about-32.webp',
});

export function About({ site, tone, more, headingLevel }) {
  // As the page lead (title is the h1), inner headings move up a level so none is skipped.
  const Sub = headingLevel === 1 ? 'h2' : 'h3';
  const SubSub = headingLevel === 1 ? 'h3' : 'h4';
  const avatar = imageProps(
    site.identity.avatar || portraitOf(site.identity.name),
    '(max-width: 560px) 90vw, 480px'
  );
  const exp = site.experience ?? [];
  const certs = site.certifications ?? [];

  return (
    <Section
      as="section"
      tone={tone}
      data-lead={headingLevel === 1 || undefined}
      id="about"
      aria-labelledby="about-title"
    >
      <div className={styles.about}>
        <Reveal className={styles.aboutMedia}>
          <Image className={styles.avatar} reveal cover {...avatar} />
          <div className={styles.aboutCard}>
            <span className={styles.aboutCardName}>{site.identity.name}</span>
            <span className={styles.aboutCardMeta}>
              <Icon icon="map-pin" size={16} /> {site.identity.location}
            </span>
          </div>
        </Reveal>

        <div className={styles.aboutBody}>
          <SectionHeader
            id="about-title"
            eyebrow="About"
            title={site.about.heading}
            headingLevel={headingLevel}
          />
          <Reveal
            className={styles.prose}
            // Sanitised in WordPress with wp_kses_post before it leaves the CMS.
            dangerouslySetInnerHTML={{ __html: site.about.body }}
          />
          <Reveal className={styles.aboutActions}>
            <Button
              href="/contact"
              iconEnd="arrow-right"
              iconHoverShift
              data-track="cta_about"
            >
              Work with me
            </Button>
            {site.identity.resumeUrl && (
              <Button
                ghost
                href={site.identity.resumeUrl}
                download
                icon="download"
                data-track="resume_download"
              >
                Download résumé
              </Button>
            )}
            {more?.href && (
              <Button secondary href={more.href} iconEnd="arrow-right" iconHoverShift>
                {more.label}
              </Button>
            )}
          </Reveal>
        </div>
      </div>

      {/* On the homepage (with a link to /about) only the bio shows; the full page has the rest. */}
      {!more && (
        <>
          {site.skills?.length > 0 && (
            <div className={styles.skills}>
              {site.skills.map(group => (
                <Reveal key={group.group} className={styles.skillGroup}>
                  <Sub className={styles.skillTitle}>{group.group}</Sub>
                  <ul className={styles.chips}>
                    {group.items.map(item => (
                      <li key={item} className={styles.chip}>
                        {item}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              ))}
            </div>
          )}

          <div className={styles.resume}>
            {exp.length > 0 && (
              <div>
                <Heading level={4} as={Sub} className={styles.subheading}>
                  {site.sections.experienceTitle}
                </Heading>
                <ol className={styles.timeline}>
                  {exp.map(job => (
                    <Reveal
                      as="li"
                      key={`${job.company}-${job.start}`}
                      className={styles.timelineItem}
                    >
                      <span className={styles.timelineDot} aria-hidden />
                      <p className={styles.timelineDates}>
                        {formatMonth(job.start)} –{' '}
                        {job.end ? formatMonth(job.end) : 'Present'}
                        {job.type && <span className={styles.tag}>{job.type}</span>}
                      </p>
                      <SubSub className={styles.timelineRole}>{job.title}</SubSub>
                      <p className={styles.timelineCompany}>
                        {job.companyUrl ? (
                          <a
                            href={job.companyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {job.company}
                          </a>
                        ) : (
                          job.company
                        )}
                        {job.location && ` · ${job.location}`}
                      </p>
                      {job.highlights?.length > 0 && (
                        <ul className={styles.timelineHighlights}>
                          {job.highlights.map(item => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      )}
                    </Reveal>
                  ))}
                </ol>
              </div>
            )}
            {certs.length > 0 && (
              <div>
                <Heading level={4} as={Sub} className={styles.subheading}>
                  {site.sections.certsTitle}
                </Heading>
                <ul className={styles.certs}>
                  {certs.map(cert => (
                    <Reveal as="li" key={cert.title} className={styles.cert}>
                      <IssuerMark cert={cert} />
                      <span className={styles.certTitle}>
                        {cert.url ? (
                          <a href={cert.url} target="_blank" rel="noopener noreferrer">
                            {cert.title}
                          </a>
                        ) : (
                          cert.title
                        )}
                      </span>
                      <span className={styles.certDates}>
                        <span className={styles.certIssuer} data-brand={brandOf(cert)}>
                          {cert.issuer}
                        </span>
                        {cert.issued && formatMonth(cert.issued)}
                        {cert.expires && ` · valid to ${formatMonth(cert.expires)}`}
                      </span>
                    </Reveal>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </>
      )}
    </Section>
  );
}

/* ---------------------------------------------------------------- Company */

export function Company({ site, tone }) {
  const company = site.company;
  if (!company?.name) return null;
  const url = company.url
    ? `${company.url}${company.url.includes('?') ? '&' : '?'}utm_source=princeantil&utm_medium=portfolio&utm_campaign=founder_section`
    : null;

  return (
    <Section
      as="section"
      tone={tone}
      id="company"
      aria-labelledby="company-title"
    >
      <Reveal className={styles.company}>
        <div className={styles.companyGlow} aria-hidden />
        <div className={styles.companyText}>
          <p className={styles.eyebrow}>
            Founder{company.founded && ` · since ${company.founded}`}
          </p>
          <Heading level={3} as="h2" id="company-title" className={styles.companyTitle}>
            {company.name}
            {company.tagline && (
              <span className={styles.companyTagline}>{company.tagline}</span>
            )}
          </Heading>
          <Text as="p" size="l" className={styles.cardText}>
            {company.body}
          </Text>
          <div className={styles.headerActions}>
            <Button href="/contact?type=Team%20project" data-track="cta_company_contact">
              Plan a team project
            </Button>
            {url && (
              <Button ghost href={url} iconEnd="external" data-track="click_sharpmonks">
                {company.cta || `Visit ${company.name}`}
              </Button>
            )}
          </div>
        </div>
        {company.services?.length > 0 && (
          <ul className={styles.companyList}>
            {company.services.map(item => (
              <li key={item}>
                <Icon icon="check" size={18} /> {item}
              </li>
            ))}
          </ul>
        )}
      </Reveal>
    </Section>
  );
}

/* ---------------------------------------------------------------- Testimonials */

export function Testimonials({ site, tone, limit, more, autoPlay }) {
  const items = site.testimonials ?? [];
  if (!items.length) return null;
  const shown = limit ? items.slice(0, limit) : items;
  const label = shown.every(item => isLinkedIn(item.url)) ? 'LinkedIn recommendations' : 'Recommendations';
  return (
    <Section
      as="section"
      tone={tone}
      id="testimonials"
      aria-labelledby="testimonials-title"
    >
      <RecommendationCarousel
        items={shown}
        label={label}
        autoPlay={autoPlay}
        header={
          <SectionHeader
            id="testimonials-title"
            eyebrow={label}
            title={site.sections.testimonialsTitle}
          />
        }
      />
      {site.local?.reviewUrl && (
        <p className={styles.reviewLink}>
          <a
            href={site.local.reviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-track="click_google_review"
          >
            Worked together? Leave a Google review <Icon icon="external" size={16} />
          </a>
        </p>
      )}
      <More more={more} />
    </Section>
  );
}

/* ---------------------------------------------------------------- FAQ */

export function Faq({ site, tone }) {
  const faqs = site.faqs ?? [];
  if (!faqs.length) return null;
  return (
    <Section
      as="section"
      tone={tone}
      id="faq"
      aria-labelledby="faq-title"
    >
      <div className={styles.faqLayout}>
        <SectionHeader split={false} id="faq-title" eyebrow="FAQ" title={site.sections.faqTitle}>
          <Text as="p" className={styles.intro}>
            Something else on your mind?{' '}
            <RouterLink to="/contact" className={styles.inlineLink}>
              Ask me directly
            </RouterLink>
            .
          </Text>
        </SectionHeader>
        <div className={styles.faqList}>
          {faqs.map(faq => (
            <details key={faq.question} className={styles.faq} name="faq">
              <summary className={styles.faqQuestion}>
                {faq.question}
                <Icon icon="plus" className={styles.faqIcon} />
              </summary>
              <Text as="p" className={styles.faqAnswer}>
                {faq.answer}
              </Text>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}

/* ---------------------------------------------------------------- Blog */

export function LatestPosts({ site, tone, limit, more }) {
  const posts = site.posts ?? [];
  if (!posts.length) return null;
  const shown = limit ? posts.slice(0, limit) : posts;
  return (
    <Section
      as="section"
      tone={tone}
      id="insights"
      aria-labelledby="insights-title"
    >
      <SectionHeader
        id="insights-title"
        eyebrow="Insights"
        title={site.sections.blogTitle}
        intro={site.sections.blogIntro}
      />
      <div className={styles.moreGrid}>
        {shown.map((post, index) => (
          <Reveal key={post.slug} delay={index * 4}>
            <PostCard post={post} />
          </Reveal>
        ))}
      </div>
      <div className={styles.center}>
        <Button ghost href="/insights" iconEnd="arrow-right" iconHoverShift>
          All insights
        </Button>
      </div>
      <More more={more} />
    </Section>
  );
}

/* ---------------------------------------------------------------- Final CTA */

export function FinalCta({ site, tone }) {
  const { identity, leads, sections } = site;
  return (
    <Section
      as="section"
      tone={tone}
      id="cta"
      aria-labelledby="cta-title"
    >
      <Reveal className={styles.cta}>
        <div className={styles.ctaGlow} aria-hidden />
        <Heading
          level={2}
          as="h2"
          id="cta-title"
          className={styles.ctaTitle}
          align="center"
        >
          <RichTitle text={sections.ctaTitle} />
        </Heading>
        <Text as="p" size="l" align="center" className={styles.ctaText}>
          {sections.ctaBody}
        </Text>
        <div className={styles.ctaActions}>
          <Button
            href="/contact"
            iconEnd="arrow-right"
            iconHoverShift
            data-track="cta_final"
          >
            Start a project
          </Button>
          {leads.bookingUrl && (
            <Button
              ghost
              href={leads.bookingUrl}
              icon="calendar"
              data-track="booking_click"
            >
              Book a call
            </Button>
          )}
          {identity.whatsapp && (
            <Button
              ghost
              href={`https://wa.me/${identity.whatsapp}`}
              icon="whatsapp"
              data-track="contact_whatsapp"
            >
              WhatsApp
            </Button>
          )}
        </div>
        {leads.responseTime && (
          <p className={styles.ctaNote}>
            <Icon icon="clock" size={16} /> {leads.responseTime}
          </p>
        )}
      </Reveal>
    </Section>
  );
}

/* ---------------------------------------------------------------- Labs */

const LAB_STATUS = {
  live: 'Live',
  beta: 'Beta',
  building: 'In development',
  concept: 'Concept',
};

export function Labs({ site, tone, limit, more, headingLevel }) {
  // As the page lead (title is the h1), inner headings move up a level so none is skipped.
  const Sub = headingLevel === 1 ? 'h2' : 'h3';
  const labs = (site.labs ?? []).slice(0, limit ?? undefined);
  if (!labs.length) return null;
  return (
    <Section
      as="section"
      tone={tone}
      data-lead={headingLevel === 1 || undefined}
      id="labs"
      aria-labelledby="labs-title"
    >
      <SectionHeader
        id="labs-title"
        headingLevel={headingLevel}
        eyebrow="Labs · open source & products"
        title={site.sections.labsTitle}
        intro={site.sections.labsIntro}
      />
      <div className={styles.labsGrid}>
        {labs.map((lab, index) => (
          <Reveal
            as="article"
            key={lab.title}
            className={styles.lab}
            delay={(index % 3) * 4}
          >
            <div className={styles.labTop}>
              <span className={styles.cardIcon} data-accent>
                <Icon icon={lab.icon} />
              </span>
              <span className={styles.labStatus} data-status={lab.status}>
                {LAB_STATUS[lab.status] ?? lab.status}
              </span>
            </div>
            {lab.kind && <p className={styles.moreMeta}>{lab.kind}</p>}
            <Heading level={4} as={Sub} className={styles.cardTitle}>
              {lab.title}
            </Heading>
            {lab.tagline && <p className={styles.labTagline}>{lab.tagline}</p>}
            <Text as="p" size="s" className={styles.cardText}>
              {lab.summary}
            </Text>
            {lab.features?.length > 0 && (
              <ul className={styles.checks}>
                {lab.features.slice(0, 4).map(feature => (
                  <li key={feature}>
                    <Icon icon="check" size={18} /> {feature}
                  </li>
                ))}
              </ul>
            )}
            {lab.stack?.length > 0 && (
              <ul className={styles.labStack} aria-label="Tech stack">
                {lab.stack.map(item => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
            <div className={styles.cardFooter}>
              {lab.repoUrl && (
                <a
                  className={styles.cardLink}
                  href={lab.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-track="lab_repo"
                >
                  <Icon icon="github" size={18} /> Source
                </a>
              )}
              {lab.demoUrl && (
                <a
                  className={styles.cardLink}
                  href={lab.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-track="lab_demo"
                >
                  Live demo <Icon icon="external" size={16} />
                </a>
              )}
              {!lab.repoUrl && !lab.demoUrl && (
                <RouterLink
                  className={styles.cardLink}
                  to={`/contact?type=${encodeURIComponent(lab.title)}`}
                  data-track="lab_interest"
                >
                  Want this for your store? <Icon icon="arrow-right" size={18} />
                </RouterLink>
              )}
            </div>
          </Reveal>
        ))}
      </div>
      <More more={more} />
    </Section>
  );
}

/* ---------------------------------------------------------------- Client showcase */

const hostOf = url => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

function ClientCard({ client, size }) {
  const host = hostOf(client.url);
  const shot = imageProps(
    client.screenshot,
    size === 'large'
      ? '(max-width: 696px) 92vw, (max-width: 1280px) 50vw, 680px'
      : '(max-width: 696px) 92vw, (max-width: 1280px) 45vw, 340px'
  );
  return (
    <article
      className={styles.client}
      data-size={size}
      style={client.accent ? { '--brand': client.accent } : undefined}
    >
      {/* The whole card is clickable through the "Visit live store" link stretched over it,
          so the link's spoken name stays short and matches what is on screen. */}
      <div className={styles.clientLink}>
        <div className={styles.browser}>
          <div className={styles.browserBar} aria-hidden>
            <span className={styles.browserDots}>
              <i />
              <i />
              <i />
            </span>
            <span className={styles.browserUrl}>{host}</span>
          </div>
          <div className={styles.browserView}>
            {shot ? (
              <Image
                {...shot}
                alt={shot.alt || `${client.name} storefront`}
              />
            ) : (
              <span className={styles.browserFallback}>{client.name}</span>
            )}
          </div>
        </div>
        <div className={styles.clientBody}>
          <div className={styles.clientHead}>
            <h3 className={styles.clientName}>{client.name}</h3>
            {client.platform && (
              <span className={styles.platformBadge}>{client.platform}</span>
            )}
          </div>
          <p className={styles.clientMeta}>
            {[client.industry, client.market].filter(Boolean).join(' · ')}
          </p>
          {size === 'large' && client.summary && (
            <p className={styles.clientSummary}>{client.summary}</p>
          )}
          {client.work && <p className={styles.clientWork}>{client.work}</p>}
          <a
            className={`${styles.cardLink} ${styles.stretched}`}
            href={client.url}
            target="_blank"
            rel="noopener"
            data-track="client_showcase_click"
            aria-label={`Visit live store: ${client.name} (opens in a new tab)`}
          >
            Visit live store <Icon icon="external" size={16} />
          </a>
        </div>
      </div>
    </article>
  );
}

export function ClientShowcase({ site, tone, limit, more, headingLevel }) {
  const clients = site.clients ?? [];
  if (!clients.length) return null;
  const all = [...clients.filter(c => c.featured), ...clients.filter(c => !c.featured)];
  const ordered = limit ? all.slice(0, limit) : all;
  const platforms = [...new Set(clients.map(c => c.platform).filter(Boolean))];
  const markets = new Set(
    clients.flatMap(c => (c.market || '').split('·')[0].trim()).filter(Boolean)
  );

  return (
    <Section
      as="section"
      tone={tone}
      id="clients"
      aria-labelledby="clients-title"
    >
      <SectionHeader
        id="clients-title"
        headingLevel={headingLevel}
        eyebrow="Client showcase · live stores"
        title={site.sections.clientsTitle}
        intro={site.sections.clientsIntro}
        more={more}
      />
      {!limit && (
        <ul className={styles.clientStats} aria-label="Showcase at a glance">
          <li>
            <strong>{clients.length}</strong> live stores
          </li>
          <li>
            <strong>{markets.size}</strong> countries
          </li>
          <li>
            <strong>{platforms.length}</strong> platforms: {platforms.join(', ')}
          </li>
        </ul>
      )}
      <div className={styles.clientGrid} data-teaser={Boolean(limit) || undefined}>
        {ordered.map((client, index) => (
          <Reveal
            key={client.url || client.name}
            delay={(index % 4) * 3}
            className={styles.clientCell}
            data-size={index < 4 ? 'large' : 'small'}
          >
            <ClientCard
              client={client}
              index={index}
              size={index < 4 ? 'large' : 'small'}
            />
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

/* ---------------------------------------------------------------- Certifications */

const ISSUERS = {
  Adobe: 'Adobe / Magento',
  BigCommerce: 'BigCommerce',
  Shopify: 'Shopify',
};

/** Which logo a certification carries: Adobe's Magento-era credentials keep the Magento mark. */
export function brandOf({ issuer = '', title = '' }) {
  if (issuer === 'Adobe' && /magento/i.test(title) && !/^adobe/i.test(title)) return 'magento';
  const brand = issuer.toLowerCase();
  return BRAND_ICONS[brand] ? brand : 'other';
}

/** The issuer's logo on its brand colour. Decorative: the issuer is always named in text as well. */
function IssuerMark({ cert }) {
  const brand = brandOf(cert);
  return (
    <span className={styles.issuerMark} data-brand={brand} aria-hidden>
      {BRAND_ICONS[brand] ? (
        <svg viewBox="0 0 24 24">
          <path d={BRAND_ICONS[brand].path} fill="currentColor" />
        </svg>
      ) : (
        <Icon icon="award" size={22} />
      )}
    </span>
  );
}

function CertCard({ cert, headingAs: Item }) {
  return (
    <Reveal as="li" className={styles.certCard}>
      <IssuerMark cert={cert} />
      <div className={styles.certCardBody}>
        <Item className={styles.certCardTitle}>{cert.title}</Item>
        <p className={styles.certDates}>
          {[
            cert.issuer,
            cert.issued && `Earned ${formatMonth(cert.issued)}`,
            cert.expires && `valid to ${formatMonth(cert.expires)}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {cert.url && (
          <a
            className={styles.cardLink}
            href={cert.url}
            target="_blank"
            rel="noopener noreferrer"
            data-track="credential_verify"
          >
            Verify credential <Icon icon="external" size={16} />
          </a>
        )}
      </div>
    </Reveal>
  );
}

/** Certifications with their issuer's logo: all of them by issuer, or the first `limit` as a teaser. */
export function Certifications({ site, tone, limit, more, headingLevel }) {
  const certs = site.certifications ?? [];
  if (!certs.length) return null;
  const Sub = headingLevel === 1 ? 'h2' : 'h3';
  const Item = headingLevel === 1 ? 'h3' : 'h4';
  const groups = [...new Set(certs.map(cert => cert.issuer))].map(issuer => ({
    issuer,
    certs: certs.filter(cert => cert.issuer === issuer),
  }));

  return (
    <Section
      as="section"
      tone={tone}
      data-lead={headingLevel === 1 || undefined}
      id="certifications"
      aria-labelledby="certifications-title"
    >
      <SectionHeader
        id="certifications-title"
        headingLevel={headingLevel}
        eyebrow="Certifications"
        title={site.sections.certsTitle}
        intro={site.sections.certsIntro}
        more={more}
      />
      {limit ? (
        <ul className={styles.certCards}>
          {certs.slice(0, limit).map(cert => (
            <CertCard key={cert.title} cert={cert} headingAs="h3" />
          ))}
        </ul>
      ) : (
        <>
          <ul className={styles.clientStats} aria-label="Certifications at a glance">
            <li>
              <strong>{certs.length}</strong> certifications
            </li>
            {groups.map(group => (
              <li key={group.issuer}>
                <strong>{group.certs.length}</strong> {ISSUERS[group.issuer] ?? group.issuer}
              </li>
            ))}
          </ul>
          <div className={styles.certGroups}>
            {groups.map(group => (
              <div key={group.issuer}>
                <Sub className={styles.certGroupTitle}>
                  {ISSUERS[group.issuer] ?? group.issuer}
                  <span className={styles.certGroupCount}>{group.certs.length}</span>
                </Sub>
                <ul className={styles.certCards}>
                  {group.certs.map(cert => (
                    <CertCard key={cert.title} cert={cert} headingAs={Item} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </>
      )}
    </Section>
  );
}

/* ---------------------------------------------------------------- LinkedIn */

/** Recent LinkedIn posts as cards that open the post on LinkedIn (no embeds: nothing third-party loads). */
export function LinkedInPosts({ site, tone, limit }) {
  const posts = site.linkedinPosts ?? [];
  if (!posts.length) return null;
  const shown = limit ? posts.slice(0, limit) : posts;
  const profile = site.social?.find(item => /linkedin/i.test(item.label))?.url;

  return (
    <Section
      as="section"
      tone={tone}
      id="linkedin"
      aria-labelledby="linkedin-title"
    >
      <SectionHeader
        id="linkedin-title"
        eyebrow="On LinkedIn"
        title={site.sections.linkedinTitle}
        intro={site.sections.linkedinIntro}
      />
      <div className={`${styles.moreGrid} ${styles.linkedinGrid}`}>
        {shown.map((post, index) => (
          <Reveal as="article" key={post.url} delay={index * 4} className={styles.moreCard}>
            <p className={styles.moreMeta}>
              <Icon icon="linkedin" size={16} className={styles.linkedinMark} />{' '}
              {post.date && <time dateTime={post.date}>{formatShortDate(post.date)}</time>}
              {post.tags?.length > 0 && ` · ${post.tags.slice(0, 2).join(' · ')}`}
            </p>
            <h3 className={styles.moreTitle}>{post.title}</h3>
            <p className={styles.moreSummary}>{post.excerpt}</p>
            <a
              className={styles.cardLink}
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              data-track="linkedin_post"
            >
              Read on LinkedIn
              <VisuallyHidden>: {post.title}</VisuallyHidden>
              <Icon icon="external" size={16} />
            </a>
          </Reveal>
        ))}
      </div>
      {profile && (
        <div className={styles.center}>
          <Button ghost href={profile} icon="linkedin" data-track="linkedin_follow">
            Follow on LinkedIn
          </Button>
        </div>
      )}
    </Section>
  );
}

/* Which sections have something to show; SectionStack uses these to keep tones alternating. */
Services.hasContent = site => Boolean(site.services?.length);
AiSolutions.hasContent = site => Boolean(site.aiSolutions?.length);
Work.hasContent = site => Boolean(site.projects?.length);
Process.hasContent = site => Boolean(site.process?.length);
Promises.hasContent = site => Boolean(site.promises?.length);
Company.hasContent = site => Boolean(site.company?.name);
Testimonials.hasContent = site => Boolean(site.testimonials?.length);
Faq.hasContent = site => Boolean(site.faqs?.length);
LatestPosts.hasContent = site => Boolean(site.posts?.length);
Labs.hasContent = site => Boolean(site.labs?.length);
ClientShowcase.hasContent = site => Boolean(site.clients?.length);
Certifications.hasContent = site => Boolean(site.certifications?.length);
LinkedInPosts.hasContent = site => Boolean(site.linkedinPosts?.length);

/**
 * Renders page sections in order, skipping empty ones, with alternating flat tones
 * (first rendered section "raised"). Each item: [Component, props?].
 */
export function SectionStack({ site, items }) {
  const visible = items.filter(([Component]) => Component.hasContent?.(site) ?? true);
  return visible.map(([Component, props = {}], index) => (
    <Component
      key={index}
      site={site}
      tone={index % 2 === 0 ? 'raised' : 'base'}
      {...props}
    />
  ));
}
