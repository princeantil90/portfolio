import { describe, expect, it } from 'vitest';
import seed from '../../wordpress/pa-headless/seed/seed.json';
import { pickLayout } from '~/lib/layout';
import { seedToSite } from '~/lib/seed-adapter';

describe('layout data for the menu', () => {
  const site = seedToSite(seed);

  it('carries the counts shown beside menu links, not the full lists', () => {
    const layout = pickLayout(site);
    expect(layout.counts).toEqual({ '/work': site.clients.length, '/services': site.services.length });
    expect(layout.clients).toBeUndefined();
  });

  it('uses the 18 December menu: Projects, Services, AI, About, Insights, Contact', () => {
    expect(pickLayout(site).nav.map(item => item.label)).toEqual([
      'Projects',
      'Services',
      'AI',
      'About',
      'Insights',
      'Contact',
    ]);
  });
});
