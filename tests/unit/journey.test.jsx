import { renderToString } from 'react-dom/server';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import seed from '../../wordpress/pa-headless/seed/seed.json';
import { journeyStops, roadPath } from '~/lib/journey';
import { seedToSite } from '~/lib/seed-adapter';
import { loader as readinessRedirect } from '~/routes/ai-readiness-redirect';
import { Ticker, tickerRows } from '~/routes/home/hero';
import { Journey } from '~/routes/home/journey';

const site = seedToSite(seed);
const render = element =>
  renderToString(<RouterProvider router={createMemoryRouter([{ path: '/', element }], { initialEntries: ['/'] })} />);

describe('journey roadmap', () => {
  const stops = journeyStops(site);

  it('runs from the first job to today, oldest first', () => {
    expect(stops[0].year).toBe('2012');
    expect(stops.at(-1)).toMatchObject({ year: 'Now', title: site.identity.availability });
    const years = stops.slice(0, -1).map(stop => Number(stop.year));
    expect(years).toEqual([...years].sort((a, b) => a - b));
    expect(stops).toHaveLength(site.experience.length + 2); // every job, the company, today
  });

  it('puts each dated certification on the job it was earned in, once', () => {
    const at = company => stops.find(stop => stop.place?.startsWith(company)).earned;
    expect(at('Cue for Good')).toContain('Magento Certified Developer');
    expect(at('SwiftOtter')).toContain('BigCommerce Stencil Developer Certification');
    const placed = stops.flatMap(stop => stop.earned);
    expect(placed.sort()).toEqual(site.certifications.filter(c => c.issued).map(c => c.title).sort());
  });

  it('server-renders every stop, so it reads without JavaScript', () => {
    const html = render(<Journey site={site} />);
    expect(html.match(/<li data-side/g)).toHaveLength(stops.length);
    expect(html).toContain('Evelent');
  });

  it('is left out when there is no work history', () => {
    expect(Journey.hasContent({ ...site, experience: [] })).toBe(false);
  });

  it('draws one road through every pin', () => {
    expect(roadPath([])).toBe('');
    expect(roadPath([{ x: 10, y: 50 }, { x: 90, y: 250 }])).toBe('M10 0 L10 50 C10 150 90 150 90 250');
    expect(roadPath([{ x: 10, y: 50 }], 40)).toBe('M40 0 C40 25 10 25 10 50');
  });
});

describe('skills marquee', () => {
  it('shows every skill from the CMS once, split over two rows', () => {
    const rows = tickerRows(site.skills);
    const all = rows.flat();
    expect(rows).toHaveLength(2);
    expect(new Set(all.map(s => s.toLowerCase())).size).toBe(all.length);
    for (const group of site.skills) for (const item of group.items) expect(all).toContain(item);
    expect(all).toContain('MERN stack');
    expect(all.length).toBeGreaterThan(30);
  });

  it('still shows the platforms when the CMS has no skills', () => {
    expect(render(<Ticker site={{ ...site, skills: [] }} />)).toContain('Adobe Commerce');
  });
});

describe('AI readiness check', () => {
  it('moved to the AI page: the old address redirects there for good', () => {
    const response = readinessRedirect({ request: new Request('https://x.test/ai-readiness?utm_source=a') });
    expect(response.status).toBe(301);
    expect(response.headers.get('location')).toBe('/ai?utm_source=a#readiness');
  });
});
