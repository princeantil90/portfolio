import { describe, expect, it } from 'vitest';
import seed from '../../wordpress/pa-headless/seed/seed.json';
import { addHeadingIds, extractToc } from '~/components/prose/prose';
import { xmlEscape } from '~/lib/feeds.server';
import {
  seedPage,
  seedPost,
  seedPostIndex,
  seedProject,
  seedToSite,
} from '~/lib/seed-adapter';
import { buildMeta, serializeJsonLd } from '~/lib/seo';
import { pickResult, scoreQuiz } from '~/routes/ai-readiness/quiz';

describe('serializeJsonLd', () => {
  it('cannot break out of the <script> tag', () => {
    const out = serializeJsonLd({ name: '</script><script>alert(1)</script>&' });
    expect(out).not.toMatch(/[<>&]/);
    expect(JSON.parse(out).name).toBe('</script><script>alert(1)</script>&');
  });
});

describe('buildMeta', () => {
  it('emits title, canonical and social tags', () => {
    const site = seedToSite(seed);
    const tags = buildMeta({ site, title: 'Contact', path: '/contact' });
    const canonical = tags.find(t => t.rel === 'canonical');
    expect(canonical.href).toBe(`${site.seo.siteUrl}/contact`);
    expect(tags.find(t => t.title)?.title).toMatch(/Contact/);
    expect(tags.some(t => t.property === 'og:url')).toBe(true);
  });

  it('keeps every title within the 60 characters search results show', () => {
    const site = seedToSite(seed);
    const short = buildMeta({ site, title: 'Contact' }).find(t => t.title).title;
    expect(short).toBe(`Contact | ${site.identity.name}`);
    const long = 'Headless PWA for a global lab-equipment manufacturer';
    expect(buildMeta({ site, title: long }).find(t => t.title).title).toBe(long);
    expect(buildMeta({ site }).find(t => t.title).title.length).toBeLessThanOrEqual(60);
  });
});

describe('search snippets', () => {
  const site = seedToSite(seed);
  const metaFor = (item, path) =>
    buildMeta({
      site,
      title: item.seo.title || item.title,
      description: item.seo.description || item.summary || item.excerpt,
      path,
    });
  const snippets = [
    ...seed.pa_project.map(p =>
      metaFor(seedProject(seed, p.slug), `/projects/${p.slug}`)
    ),
    ...seed.page.map(p => metaFor(seedPage(seed, p.slug), `/${p.slug}`)),
  ].map(tags => ({
    title: tags.find(t => t.title).title,
    description: tags.find(t => t.name === 'description').content,
  }));

  it('every project and page title fits in 60 characters without being cut', () => {
    for (const { title } of snippets) expect(title.length, title).toBeLessThanOrEqual(60);
  });

  it('no project or page reuses the homepage description', () => {
    const home = buildMeta({ site }).find(t => t.name === 'description').content;
    for (const { title, description } of snippets)
      expect(description, title).not.toBe(home);
  });
});

describe('seed content', () => {
  const site = seedToSite(seed);

  it('has every section the homepage renders', () => {
    for (const key of [
      'identity',
      'hero',
      'services',
      'aiSolutions',
      'projects',
      'clients',
      'labs',
      'faqs',
      'posts',
      'leads',
      'seo',
    ]) {
      expect(site[key], key).toBeTruthy();
    }
    expect(site.clients).toHaveLength(11);
    expect(site.labs.length).toBeGreaterThanOrEqual(5);
    expect(
      site.clients.every(
        c => c.url.startsWith('https://') && c.screenshot?.srcset.length === 3
      )
    ).toBe(true);
  });

  it('resolves every project and post by slug', () => {
    for (const project of site.projects)
      expect(seedProject(seed, project.slug)?.title).toBe(project.title);
    for (const post of seedPostIndex(seed)) {
      const full = seedPost(seed, post.slug);
      expect(full.content.length).toBeGreaterThan(200);
      expect(full.related.length).toBeGreaterThan(0);
    }
  });

  it('every blog post links somewhere useful (lead path)', () => {
    for (const post of seed.post)
      expect(post.content).toMatch(/href="\/(contact|ai-readiness)/);
  });
});

describe('prose helpers', () => {
  it('adds unique ids, lazy-loads media and builds a TOC', () => {
    const html = addHeadingIds(
      '<h2>Intro</h2><h2>Intro</h2><h3 id="keep">Sub</h3><img src="a.jpg">'
    );
    expect(html).toContain('id="intro"');
    expect(html).toContain('id="intro-x"');
    expect(html).toContain('id="keep"');
    expect(html).toContain('loading="lazy"');
    expect(extractToc(html).map(i => i.id)).toEqual(['intro', 'intro-x', 'keep']);
  });
});

describe('quiz scoring', () => {
  const questions = [
    { answers: [{ points: 0 }, { points: 2 }] },
    { answers: [{ points: 0 }, { points: 3 }] },
  ];
  it('scores as a percentage of the maximum', () => {
    expect(scoreQuiz(questions, [2, 3])).toBe(100);
    expect(scoreQuiz(questions, [0, 0])).toBe(0);
    expect(scoreQuiz(questions, [2, 0])).toBe(40);
  });
  it('picks the highest band reached', () => {
    const bands = [
      { min: 0, title: 'a' },
      { min: 50, title: 'b' },
      { min: 80, title: 'c' },
    ];
    expect(pickResult(bands, 65).title).toBe('b');
    expect(pickResult(bands, 95).title).toBe('c');
  });
});

it('xmlEscape neutralises markup', () => {
  expect(xmlEscape(`<a href="x">'&'</a>`)).toBe(
    '&lt;a href=&quot;x&quot;&gt;&apos;&amp;&apos;&lt;/a&gt;'
  );
});

describe('hero credential cards', () => {
  it('parses one card per line, with optional comma-separated logos', () => {
    const story = seedToSite({
      ...seed,
      settings: {
        ...seed.settings,
        hero_story:
          '3× | Adobe Certified Expert | Magento 2 | \nMERN | Full stack | M·E·R·N | mongodb, react',
      },
    }).hero.story;
    expect(story).toEqual([
      { big: '3×', small: 'Adobe Certified Expert', caption: 'Magento 2', logos: [] },
      {
        big: 'MERN',
        small: 'Full stack',
        caption: 'M·E·R·N',
        logos: ['mongodb', 'react'],
      },
    ]);
  });

  it('every bundled logo name used in the seed exists', async () => {
    const { BRAND_ICONS } = await import('~/routes/home/brand-icons');
    const names = seedToSite(seed).hero.story.flatMap(item => item.logos);
    expect(names.length).toBeGreaterThan(0);
    for (const name of names)
      expect(name === 'pa' || /^https:\/\//.test(name) || name in BRAND_ICONS).toBe(true);
  });
});

describe('dedicated page copy', () => {
  const PAGES = ['services', 'ai', 'work', 'labs', 'about', 'insights'];

  it('every page has a title, intro, SEO copy and a teaser link label', () => {
    const { pages } = seedToSite(seed);
    for (const name of PAGES) {
      const page = pages[name];
      expect(page.title, name).toBeTruthy();
      expect(page.seoTitle, name).toBeTruthy();
      expect(page.moreLabel, name).toBeTruthy();
      expect(page.seoDescription.length, name).toBeGreaterThanOrEqual(120);
      expect(page.seoDescription.length, name).toBeLessThanOrEqual(170);
    }
    const titles = PAGES.map(name => pages[name].seoTitle);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('falls back to the section copy when WordPress has no page fields yet', () => {
    const settings = Object.fromEntries(
      Object.entries(seed.settings).filter(([key]) => !key.startsWith('page_'))
    );
    const { pages, sections } = seedToSite({ ...seed, settings });
    for (const name of PAGES) {
      expect(pages[name].title, name).toBeTruthy();
      expect(pages[name].seoTitle, name).toBe(pages[name].title.replace(/\*/g, ''));
      expect(pages[name].moreLabel, name).toBeTruthy();
    }
    expect(pages.services.title).toBe(sections.servicesTitle);
    expect(pages.insights.intro).toBe(sections.blogIntro);
  });
});

describe('client screenshots', () => {
  it('offer a small size for cards, and every listed file exists', async () => {
    const { existsSync } = await import('node:fs');
    const site = seedToSite(seed);
    const shots = site.clients.map(c => c.screenshot).filter(Boolean);
    expect(shots.length).toBeGreaterThan(0);
    for (const shot of shots) {
      expect(Math.min(...shot.srcset.map(s => s.width))).toBeLessThanOrEqual(720);
      for (const { url } of shot.srcset)
        expect(existsSync(`public${url}`), url).toBe(true);
    }
  });
});
