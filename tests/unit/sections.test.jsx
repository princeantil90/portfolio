import { renderToString } from 'react-dom/server';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import seed from '../../wordpress/pa-headless/seed/seed.json';
import { seedToSite } from '~/lib/seed-adapter';
import {
  About,
  AiSolutions,
  ClientShowcase,
  Labs,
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
