import { describe, expect, it } from 'vitest';
import { familyOf, filterOptions, industriesOf } from '~/lib/work-filters';

describe('work filters', () => {
  it('groups platform names into families', () => {
    expect(familyOf('Adobe Commerce + GraphCommerce')).toBe('adobe');
    expect(familyOf('Magento 2 + GraphCommerce')).toBe('adobe');
    expect(familyOf('BigCommerce Catalyst + B2B Edition')).toBe('bigcommerce');
    expect(familyOf('Shopify Plus')).toBe('shopify');
    expect(familyOf('Claude Code, Skills & Plugins')).toBe('ai');
    expect(familyOf('Next.js + Sanity')).toBe('custom');
    expect(familyOf('')).toBe('custom');
  });

  it('lists All first, then only families that have projects, with counts', () => {
    const projects = [
      { platform: 'BigCommerce Stencil' },
      { platform: 'BigCommerce App' },
      { platform: 'Magento 2' },
    ];
    expect(filterOptions(projects)).toEqual([
      { id: 'all', label: 'All', count: 3 },
      { id: 'adobe', label: 'Adobe Commerce', count: 1 },
      { id: 'bigcommerce', label: 'BigCommerce', count: 2 },
    ]);
  });

  it('collects unique industries from projects and clients, skipping blanks and catch-alls', () => {
    const site = {
      projects: [{ industry: 'Precious metals' }, { industry: 'Multi-industry' }, { industry: '' }],
      clients: [{ industry: 'Beauty retail' }, { industry: 'Precious metals' }],
    };
    expect(industriesOf(site)).toEqual(['Beauty retail', 'Precious metals']);
  });
});
