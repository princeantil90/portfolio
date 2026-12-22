import { readFileSync } from 'node:fs';
import { renderToString } from 'react-dom/server';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import seed from '../../wordpress/pa-headless/seed/seed.json';
import { themes } from '~/components/theme-provider/theme';
import { seedToSite } from '~/lib/seed-adapter';
import { stackOf } from '~/lib/tech-stack';
import { FeaturedProject } from '~/routes/home/featured-project';
import { Hero } from '~/routes/home/hero';

const site = seedToSite(seed);

function render(element) {
  const router = createMemoryRouter([{ path: '/', element }], { initialEntries: ['/'] });
  return renderToString(<RouterProvider router={router} />);
}

/** WCAG 2 contrast ratio between two 6-digit hex colours. */
function contrast(a, b) {
  const luminance = hex => {
    const [r, g, bl] = [1, 3, 5].map(i => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const stops = gradient => gradient.match(/#[0-9a-f]{6}/gi);

describe('rainbow tokens', () => {
  it.each(['dark', 'light'])('%s: every rainbow colour passes AA on both surfaces', name => {
    const t = themes[name];
    const colours = stops(t.textGradient);
    expect(colours.length).toBeGreaterThanOrEqual(5);
    for (const colour of colours) {
      expect(contrast(colour, t.background), colour).toBeGreaterThanOrEqual(4.5);
      expect(contrast(colour, t.backgroundLight), colour).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(['dark', 'light'])('%s: the inverse rainbow passes AA on ink cards', name => {
    const t = themes[name];
    for (const colour of stops(t.textGradientInverse)) {
      expect(contrast(colour, t.text), colour).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('no blue brand tokens remain', () => {
    for (const name of ['dark', 'light']) {
      expect(themes[name].brandBlue).toBeUndefined();
      expect(themes[name].brandText).toBeUndefined();
    }
  });

  it('em text uses the rainbow gradient everywhere it is styled', () => {
    for (const file of [
      'app/components/heading/heading.module.css',
      'app/routes/home/hero.module.css',
      'app/global.css',
    ]) {
      const css = readFileSync(file, 'utf8');
      expect(css, file).toMatch(/--textGradient/);
    }
  });

  it('scroll-to-top progress ring fills with the rainbow gradient', () => {
    const css = readFileSync('app/components/scroll-top/scroll-top.module.css', 'utf8');
    expect(css).toMatch(/\.progress\s*{[^}]*stroke:\s*url\(#scroll-rainbow\)/);
    const jsx = readFileSync('app/components/scroll-top/scroll-top.jsx', 'utf8');
    expect(jsx).toMatch(/id="scroll-rainbow"/);
  });
});

describe('banner USPs: big numbers and a live proof line', () => {
  const html = render(<Hero id="intro" site={site} />);

  it('shows the numeric USPs as big stats with their labels', () => {
    const stats = [...html.matchAll(/data-stat="([^"]+)"/g)].map(m => m[1]);
    expect(stats).toEqual(['14+', '3×', '4×']);
    for (const label of ['Years in eCommerce', 'Adobe Certified Expert', 'BigCommerce Certified']) {
      expect(html).toContain(label);
    }
  });

  it('flips through the other USPs, read once by screen readers, with a pause button', () => {
    const reel = site.hero.story.filter(item => !/^\d/.test(item.big)).map(item => item.small);
    expect(reel).toEqual(
      expect.arrayContaining(['Claude & agentic AI engineer', 'MERN full-stack developer'])
    );
    const readable = html.slice(html.indexOf('aria-label="More highlights"'));
    for (const text of reel) expect(readable).toContain(text.replace('&', '&amp;'));
    expect(html).toMatch(/data-reel[^>]*aria-hidden="true"|aria-hidden="true"[^>]*data-reel/);
    // One button pauses all banner motion, so it is labelled for that (WCAG 2.2.2).
    expect(html).toMatch(/<button[^>]*aria-label="Pause animations"/);
  });

  it('replaces the old grey proof line and has no marquee', () => {
    expect(html).not.toContain(site.hero.eyebrow);
    expect(html).not.toContain('data-usps');
  });
});

describe('project tech logos', () => {
  it('maps tech names to logos and keeps unknown ones as text', () => {
    expect(stackOf(['Next.js', 'GraphQL Mesh', 'Claude Code', 'MCP', 'Adobe Commerce'])).toEqual([
      expect.objectContaining({ name: 'Next.js', icon: expect.objectContaining({ slug: 'nextdotjs' }) }),
      expect.objectContaining({ name: 'GraphQL Mesh', icon: expect.objectContaining({ slug: 'graphql' }) }),
      expect.objectContaining({ name: 'Claude Code', icon: expect.objectContaining({ slug: 'claude' }) }),
      expect.objectContaining({ name: 'MCP', icon: expect.objectContaining({ slug: 'mcp' }) }),
      { name: 'Adobe Commerce', icon: null },
    ]);
  });

  it.each([
    ['headless-pwa-lab-equipment', ['nextdotjs', 'graphql', 'contentful', 'pwa']],
    ['catalyst-b2b-firearms-manufacturer', ['bigcommerce', 'nextdotjs', 'cloudflare', 'typescript']],
    ['agentic-ai-engineering-platform', ['claude', 'mcp', 'github']],
    ['nikarch-architecture-studio', ['nextdotjs', 'react', 'typescript', 'tailwindcss', 'sanity']],
  ])('%s card shows its tech logos in the screen tiles', (slug, logos) => {
    const project = site.projects.find(p => p.slug === slug);
    const html = render(<FeaturedProject project={project} index={0} />);
    for (const logo of logos) expect(html).toContain(`data-tile="true" data-logo="${logo}"`);
    expect(html).not.toMatch(/aria-label="Built with"/);
  });
});

describe('latest project', () => {
  it('NIKARCH leads the project list as a featured project linked to the live site', () => {
    const [latest] = site.projects;
    expect(latest).toMatchObject({
      slug: 'nikarch-architecture-studio',
      featured: true,
      liveUrl: 'https://nikarch.in/',
      year: '2026',
    });
    expect(latest.title).toMatch(/NIKARCH/);
    expect(latest.results.length).toBeGreaterThanOrEqual(3);
  });
});
