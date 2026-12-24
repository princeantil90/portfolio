import { existsSync, readFileSync } from 'node:fs';
import { renderToString } from 'react-dom/server';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import seed from '../../wordpress/pa-headless/seed/seed.json';
import { Footer } from '~/components/footer';
import { seedToSite } from '~/lib/seed-adapter';
import { Hero } from '~/routes/home/hero';
import { brandOf, Certifications, ClientShowcase, LinkedInPosts } from '~/routes/home/sections';

const site = seedToSite(seed);
const pub = path => new URL(`../../public${path}`, import.meta.url);

function render(element) {
  const router = createMemoryRouter([{ path: '/', element }], { initialEntries: ['/'] });
  return renderToString(<RouterProvider router={router} />);
}

describe('NIKARCH in the client showcase', () => {
  const nikarch = site.clients.find(c => c.name === 'NIKARCH');

  it('is a featured client with a live URL and bundled screenshots', () => {
    expect(nikarch).toBeTruthy();
    expect(nikarch.url).toBe('https://nikarch.in/');
    expect(nikarch.featured).toBe(true);
    for (const size of [32, 1440, 2880]) {
      expect(existsSync(pub(`/showcase/nikarch-${size}.webp`))).toBe(true);
    }
  });

  it('shows in the homepage teaser of "Stores I’ve helped build and grow"', () => {
    const html = render(<ClientShowcase site={site} limit={3} />);
    expect(html).toContain('NIKARCH');
    expect(html).toContain('href="https://nikarch.in/"');
  });
});

describe('résumé download on the banner', () => {
  it('links the banner to a bundled PDF with a download attribute', () => {
    const url = site.identity.resumeUrl;
    expect(url).toMatch(/^\/.+\.pdf$/);
    expect(existsSync(pub(url))).toBe(true);
    const html = render(<Hero id="intro" site={site} />);
    expect(html).toMatch(new RegExp(`<a[^>]+href="${url}"[^>]+download`));
    expect(html).toContain('Download résumé');
  });
});

describe('LinkedIn posts section', () => {
  it('reads posts from the seed, newest first', () => {
    const posts = site.linkedinPosts;
    expect(posts.length).toBeGreaterThanOrEqual(3);
    const dates = posts.map(p => p.date);
    expect([...dates].sort().reverse()).toEqual(dates);
    for (const post of posts) {
      expect(post.url).toMatch(/^https:\/\/www\.linkedin\.com\/feed\/update\/urn:li:activity:\d+\/$/);
      expect(post.title).toBeTruthy();
      expect(post.excerpt).toBeTruthy();
    }
  });

  it('renders each post as an outbound card plus a follow link', () => {
    const html = render(<LinkedInPosts site={site} limit={3} />);
    expect((html.match(/<article/g) ?? []).length).toBe(3);
    expect(html).toContain(site.linkedinPosts[0].url);
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('Follow on LinkedIn');
  });
});

describe('certifications page', () => {
  it('has page copy and lists every certification under its issuer', () => {
    expect(site.pages.certifications.title).toBeTruthy();
    const html = render(<Certifications site={site} headingLevel={1} />);
    expect(html).toMatch(/<h1[^>]*>/);
    for (const cert of site.certifications) {
      expect(html).toContain(cert.title.replace(/&/g, '&amp;'));
    }
    expect(html).toContain('Adobe');
    expect(html).toContain('BigCommerce');
  });

  it('shows the issuer logo on every certification, and only the first ones as a teaser', () => {
    const cards = html => html.match(/data-brand="(adobe|magento|bigcommerce|shopify)" aria-hidden/g) ?? [];
    expect(cards(render(<Certifications site={site} />))).toHaveLength(site.certifications.length);
    const teaser = render(<Certifications site={site} limit={6} more={{ href: '/certifications', label: 'All' }} />);
    expect(cards(teaser)).toHaveLength(6);
    expect(teaser).toContain('href="/certifications"');
    expect(brandOf({ issuer: 'Adobe', title: 'Magento Certified Developer' })).toBe('magento');
    expect(brandOf({ issuer: 'Adobe', title: 'Adobe Certified Expert – Magento Commerce Developer' })).toBe('adobe');
    expect(brandOf({ issuer: 'Acme', title: 'Anything' })).toBe('other');
  });

  it('links a verifiable credential', () => {
    expect(site.certifications.some(c => c.url.startsWith('https://www.credly.com/'))).toBe(true);
  });

  it('is routed, listed in the sitemap and linked from the footer', () => {
    expect(readFileSync(new URL('../../app/routes.js', import.meta.url), 'utf8')).toContain(
      "route('certifications'"
    );
    expect(
      readFileSync(new URL('../../app/routes/sitemap[.]xml.js', import.meta.url), 'utf8')
    ).toContain("'/certifications'");
    expect(render(<Footer site={site} />)).toContain('href="/certifications"');
  });
});

describe('footer', () => {
  it('no longer carries the "Built for speed" line', () => {
    expect(render(<Footer site={site} />)).not.toContain('Built for speed');
  });
});
