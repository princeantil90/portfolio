import { renderToString } from 'react-dom/server';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import seed from '../../wordpress/pa-headless/seed/seed.json';
import { seedToSite } from '~/lib/seed-adapter';
import { currentSlide, isLinkedIn } from '~/routes/home/recommendations';
import {
  About,
  AiSolutions,
  ClientShowcase,
  Labs,
  Promises,
  Services,
  Testimonials,
  Work,
} from '~/routes/home/sections';

const site = seedToSite(seed);

/** Server-render one section inside a router (the sections use router links). */
function render(element) {
  const router = createMemoryRouter([{ path: '/', element }], { initialEntries: ['/'] });
  return renderToString(<RouterProvider router={router} />);
}

const count = (html, pattern) => (html.match(pattern) ?? []).length;
/** Text as it appears in rendered HTML. */
const escaped = text =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

describe('section teaser mode', () => {
  it('Services limit=3 renders 3 cards and a link to /services', () => {
    const html = render(
      <Services
        site={site}
        limit={3}
        more={{ href: '/services', label: 'All services' }}
      />
    );
    expect(count(html, /<article/g)).toBe(3);
    expect(html).toContain('href="/services"');
    expect(html).toContain('All services');
  });

  it('Labs limit=3 renders 3 projects and a link to /labs', () => {
    const html = render(
      <Labs site={site} limit={3} more={{ href: '/labs', label: 'All labs projects' }} />
    );
    expect(count(html, /<article/g)).toBe(3);
    expect(html).toContain('href="/labs"');
    expect(html).not.toContain(escaped(site.labs[3].title));
  });

  it('Labs without a limit renders every project', () => {
    expect(count(render(<Labs site={site} />), /<article/g)).toBe(site.labs.length);
  });

  it('About with a link to /about keeps the bio but leaves skills and experience to that page', () => {
    const html = render(<About site={site} more={{ href: '/about', label: 'More about me' }} />);
    expect(html).toContain('href="/about"');
    expect(html).toContain(escaped(site.about.heading));
    expect(html).not.toMatch(/skillTitle/);
    expect(html).not.toMatch(/timelineRole/);
  });

  it('About shows the bundled portrait, unless WordPress has a photo', () => {
    const html = render(<About site={site} />);
    expect(html).toContain('/portrait/about-625.webp');
    expect(html).toContain(`alt="${site.identity.name} in a navy polo shirt`);
    const avatar = { url: 'https://cms.test/me.webp', width: 800, height: 1000, alt: 'Me' };
    const own = render(<About site={{ ...site, identity: { ...site.identity, avatar } }} />);
    expect(own).toContain('https://cms.test/me.webp');
    expect(own).not.toContain('/portrait/about-');
  });

  it('About without a link shows skills and experience', () => {
    const html = render(<About site={site} />);
    expect(html).toMatch(/skillTitle/);
    expect(html).toMatch(/timelineRole/);
  });

  it('Services without a limit renders every service', () => {
    const html = render(<Services site={site} />);
    expect(count(html, /<article/g)).toBe(site.services.length);
  });

  it('ClientShowcase limit=3 renders the featured stores first and no stats list', () => {
    const featured = site.clients
      .filter(client => client.featured)
      .map(client => client.name);
    const html = render(<ClientShowcase site={site} limit={3} />);
    expect(html).not.toContain('Showcase at a glance');
    featured.slice(0, 3).forEach(name => expect(html).toContain(name));
    const nonFeatured = site.clients.filter(client => !client.featured);
    if (featured.length >= 3)
      nonFeatured.forEach(client => expect(html).not.toContain(client.name));
  });

  it('Testimonials limit=1 renders one quote', () => {
    const withQuotes = {
      ...site,
      testimonials: [
        { quote: 'First quote', name: 'A', role: 'Owner' },
        { quote: 'Second quote', name: 'B', role: 'Owner' },
      ],
    };
    const html = render(<Testimonials site={withQuotes} limit={1} />);
    expect(html).toContain('First quote');
    expect(html).not.toContain('Second quote');
  });

  it('Testimonials shows every LinkedIn recommendation as a labelled carousel slide', () => {
    const html = render(<Testimonials site={site} />);
    const total = site.testimonials.length;
    expect(total).toBe(11);
    expect(html).toContain('aria-roledescription="carousel"');
    expect(count(html, /aria-roledescription="slide"/g)).toBe(total);
    expect(html).toContain(`aria-label="1 of ${total}"`);
    expect(html).toContain(`aria-label="${total} of ${total}"`);
    expect(html).toMatch(/aria-label="Previous recommendation"[^>]*disabled/);
    expect(html).toContain('aria-label="Next recommendation"');
    expect(html).toContain('Gabriel Guarino');
    expect(html).toContain('Managed Prince directly');
    expect(html).toContain('Dec 2026');
    expect(html).toContain('href="https://www.linkedin.com/in/prince-antil-4b2914a9/details/recommendations/"');
    expect(html).toContain('>GG<');
  });

  it('Testimonials keeps paragraph breaks in long recommendations', () => {
    const html = render(<Testimonials site={site} />);
    expect(html).toContain('<p>When something isn');
  });

  it('Promises renders the four promises under "Why work with me"', () => {
    const html = render(<Promises site={site} />);
    expect(html).toContain('Why work with me');
    expect(count(html, /<li/g)).toBe(4);
    expect(html).toContain('Reply within one working day');
    expect(html).toContain('You work with me directly');
  });

  it('Work with filters renders a pressed "All" button and one button per platform family', () => {
    const html = render(<Work site={site} filters />);
    expect(html).toMatch(/aria-pressed="true"[^>]*>All <span[^>]*>\d+/);
    expect(html).toContain('Adobe Commerce');
    expect(html).toContain('BigCommerce');
    expect(count(html, /aria-pressed=/g)).toBeGreaterThan(2);
  });

  it('Work shows 3 smaller case studies when limited, and all of them otherwise', () => {
    const cards = html => count(html, /<a[^>]*moreCard/g);
    const others = site.projects.filter(project => !project.featured).length;
    expect(cards(render(<Work site={site} moreLimit={3} />))).toBe(3);
    expect(cards(render(<Work site={site} />))).toBe(others);
  });

  it('Work lists the industries built for', () => {
    const html = render(<Work site={site} />);
    expect(html).toContain('Industries I’ve built for');
    expect(html).toContain('Precious metals');
    expect(html).toContain('Beauty retail');
    expect(html).not.toContain('>Multi-industry<');
  });

  it.each(['laptop', 'phone'])('a %s project with a screenshot shows it as a flat picture', device => {
    const screen = {
      url: '/showcase/bhappy-1440.webp',
      width: 1440,
      height: 900,
      alt: 'Storefront home page',
      srcset: [{ url: '/showcase/bhappy-1440.webp', width: 1440 }],
    };
    const [first, ...rest] = site.projects;
    const html = render(<Work site={{ ...site, projects: [{ ...first, featured: true, device, screen }, ...rest] }} />);
    expect(html).toMatch(/<img[^>]*alt="Storefront home page"/);
  });

  it('headingLevel=1 renders the section title as the page h1', () => {
    const html = render(<Services site={site} headingLevel={1} />);
    expect(count(html, /<h1[\s>]/g)).toBe(1);
  });

  it('Services teaser hides the deliverable checklists', () => {
    const deliverable = escaped(site.services[0].deliverables[0]);
    expect(render(<Services site={site} />)).toContain(deliverable);
    expect(render(<Services site={site} limit={3} />)).not.toContain(deliverable);
  });

  it('AiSolutions teaser hides the agent steps', () => {
    const step = escaped(site.aiSolutions[0].steps[0]);
    expect(render(<AiSolutions site={site} />)).toContain(step);
    expect(render(<AiSolutions site={site} limit={2} />)).not.toContain(step);
  });

  it('About can render its title as the page h1', () => {
    expect(count(render(<About site={site} headingLevel={1} />), /<h1[\s>]/g)).toBe(1);
  });

  it.each([
    ['Services', Services],
    ['AiSolutions', AiSolutions],
    ['Work', Work],
    ['Labs', Labs],
    ['About', About],
  ])('%s as the page lead never skips a heading level', (_, Component) => {
    const html = render(<Component site={site} headingLevel={1} />);
    const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map(match => Number(match[1]));
    expect(levels[0]).toBe(1);
    levels.forEach((level, index) => {
      if (index > 0)
        expect(level, `h${levels[index - 1]} then h${level}`).toBeLessThanOrEqual(
          levels[index - 1] + 1
        );
    });
  });
});

describe('recommendations', () => {
  it('@regression the counter reaches the last card when several fit side by side', () => {
    const offsets = Array.from({ length: 11 }, (_, i) => i * 400);
    expect(currentSlide(offsets, 0, 3200)).toBe(0);
    expect(currentSlide(offsets, 400, 3200)).toBe(1);
    expect(currentSlide(offsets, 3200, 3200)).toBe(10);
    expect(currentSlide([0, 400], 0, 0)).toBe(0); // everything fits: nothing to scroll
  });

  it('@regression only LinkedIn links are labelled as LinkedIn', () => {
    expect(isLinkedIn('https://www.linkedin.com/in/x')).toBe(true);
    expect(isLinkedIn('https://notlinkedin.com/x')).toBe(false);
    expect(isLinkedIn('')).toBe(false);
    expect(render(<Testimonials site={site} />)).toContain('Recommended on LinkedIn');
    const google = { ...site, testimonials: [{ ...site.testimonials[0], url: 'https://g.page/r/x' }] };
    const html = render(<Testimonials site={google} />);
    expect(html).toContain('Read the original');
    expect(html).not.toContain('LinkedIn');
  });
});
