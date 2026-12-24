import { expect, test } from '@playwright/test';

const PAGES = [
  '/',
  '/insights',
  '/insights/agentic-ai-ecommerce-where-it-pays-off',
  '/contact',
  '/ai',
  '/projects/headless-pwa-lab-equipment',
  '/privacy',
];

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    const text = m.text();
    // Dev-only: React Router inlines critical CSS in development, whose nonce the browser may hide.
    if (
      m.type() === 'error' &&
      !text.includes('hydrated but some attributes') &&
      !/Failed to load resource.*404/.test(text) &&
      !text.includes('challenges.cloudflare.com')
    ) {
      errors.push(text);
    }
  });
  return errors;
}

for (const path of PAGES) {
  test(`${path} renders without errors or horizontal overflow`, async ({ page }) => {
    const errors = watchErrors(page);
    const response = await page.goto(path);
    expect(response.status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
    await page.waitForTimeout(800);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test('unknown pages return a real 404 with helpful links', async ({ page }) => {
  const response = await page.goto('/this-does-not-exist');
  expect(response.status()).toBe(404);
  await expect(page.getByRole('link', { name: /back to home/i })).toBeVisible();
});

test('theme choice applies, stays after saving, and survives a reload', async ({ page, isMobile }) => {
  test.skip(isMobile, 'toggle lives in the mobile menu; covered on desktop');
  await page.goto('/');
  // Wait for hydration: the client resolves "system" to the device's light or dark setting.
  await expect(page.locator('body')).not.toHaveAttribute('data-theme', 'system');
  const before = await page.locator('body').getAttribute('data-theme');
  const saved = page.waitForResponse(res => res.url().includes('/api/set-theme'));
  const toggle = page.getByRole('switch', { name: /dark theme/i }).first();
  await expect(toggle).toHaveAttribute('aria-checked', before === 'dark' ? 'true' : 'false');
  await toggle.click();
  await saved;
  await page.waitForTimeout(300);
  const after = await page.locator('body').getAttribute('data-theme');
  expect(after).not.toBe(before);
  expect(['light', 'dark']).toContain(after);
  await expect(toggle).toHaveAttribute('aria-checked', after === 'dark' ? 'true' : 'false');
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-theme', after);
});

test('mobile menu opens, traps focus and closes with Escape', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'mobile only');
  await page.goto('/');
  const toggle = page.getByRole('button', { name: /menu/i });
  await toggle.click();
  const nav = page
    .locator('#mobile-nav, [id*="mobile"][role="dialog"], nav[aria-label*="obile"]')
    .first();
  await expect(nav).toBeVisible();
  // The open menu covers the screen below the bar, with a solid background (nothing shows through).
  await page.waitForTimeout(700);
  const panel = await page.locator('#mobile-menu').evaluate(el => ({
    height: el.getBoundingClientRect().height,
    bg: getComputedStyle(el).backgroundColor,
  }));
  const viewport = page.viewportSize();
  expect(panel.height).toBeGreaterThan(viewport.height - 100);
  expect(panel.bg).not.toMatch(/rgba\(.*,\s*0\)|transparent/);
  await page.keyboard.press('Escape');
  await expect(nav).toBeHidden();
  await expect(toggle).toBeFocused();
});

test('@regression a menu tap before the page is interactive still opens the menu', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only');
  // Hold the scripts back, as a slow phone or connection would.
  let release;
  const held = new Promise(resolve => (release = resolve));
  await page.route(/\/assets\/.*\.js$/, async route => {
    await held;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  const toggle = page.getByRole('button', { name: 'Menu', exact: true });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  release();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('navigation', { name: 'Mobile' })).toBeVisible();
  // From here on it is a normal toggle.
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('client showcase links open the live stores safely', async ({ page }) => {
  await page.goto('/work');
  const links = page.locator('#clients a[target="_blank"]');
  await expect(links).toHaveCount(11);
  for (const rel of await links.evaluateAll(els => els.map(e => e.rel)))
    expect(rel).toContain('noopener');
});

test('blog filters by topic and articles have a table of contents', async ({
  page,
  isMobile,
}) => {
  await page.goto('/insights');
  await page
    .getByRole('link', { name: /Replatforming/ })
    .first()
    .click();
  await expect(page).toHaveURL(/category=replatforming/);
  await expect(page.locator('article')).toHaveCount(1);
  await page.goto('/insights/agentic-ai-ecommerce-where-it-pays-off');
  if (isMobile)
    await page.locator('details summary', { hasText: 'On this page' }).click();
  await expect(
    page.getByRole('link', { name: '1. Catalog enrichment' }).first()
  ).toBeVisible();
});

test('AI readiness quiz produces a score and a prefilled contact link', async ({
  page,
}) => {
  // The check is a section of the AI page; its old address leads there.
  await page.goto('/ai-readiness');
  await expect(page).toHaveURL(/\/ai#readiness$/);
  await expect(page.locator('#readiness')).toBeInViewport();
  for (let i = 0; i < 12; i++) {
    const answer = page.locator('fieldset button').filter({ hasNotText: 'Back' }).last();
    if (!(await answer.isVisible().catch(() => false))) break;
    await answer.click();
  }
  await expect(page.getByRole('status')).toContainText(/AI-ready/);
  const href = await page.getByRole('link', { name: /AI roadmap/ }).getAttribute('href');
  expect(href).toMatch(/^\/contact\?type=.*&quiz=/);
});

test.describe('contact form', () => {
  test('shows inline errors before sending', async ({ page }) => {
    await page.goto('/contact');
    await page.getByRole('button', { name: /send project details/i }).click();
    await expect(page.getByText('Please tell me your name.')).toBeVisible();
    await expect(page.getByText('Please enter a valid email address.')).toBeVisible();
    await expect(page.getByLabel('Your name')).toBeFocused();
  });

  test('each error is announced with its field (aria-describedby)', async ({ page }) => {
    await page.goto('/contact');
    await page.getByLabel(/store url/i).fill('not a url !!');
    await page.getByRole('button', { name: /send project details/i }).click();
    await expect(page.getByLabel('Your name')).toHaveAccessibleDescription(/tell me your name/i);
    await expect(page.getByLabel('Work email')).toHaveAccessibleDescription(/valid email/i);
    await expect(page.getByLabel(/store url/i)).toHaveAccessibleDescription(/valid store url/i);
    await expect(page.getByLabel(/store url/i)).toHaveAttribute('aria-invalid', 'true');
  });

  test('a real person can send an enquiry', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'one real submission is enough');
    await page.goto('/contact');
    await page.getByLabel('Your name').fill('Playwright Test');
    await page.getByLabel('Work email').fill('qa@example.com');
    await page
      .getByLabel(/Tell me about your project/)
      .fill('Automated end-to-end test of the enquiry form. Please ignore.');
    await page.getByText(/I agree to be contacted/).click();
    await page.waitForTimeout(3500); // humans take longer than the bot threshold
    await page
      .waitForFunction(
        () => {
          const el = document.querySelector('[name="cf-turnstile-response"]');
          return !el || el.value;
        },
        null,
        { timeout: 20_000 }
      )
      .catch(() => {});
    await page.getByRole('button', { name: /send project details/i }).click();
    await expect(page.getByRole('status')).toContainText(/thank|received|touch/i, {
      timeout: 20_000,
    });
  });
});

// Production CSP checks need a production build: run with E2E_BASE_URL pointing at `npm run preview`.
const isDevServer = !process.env.E2E_BASE_URL;

test.describe('security', () => {
  test('HTML responses carry strict security headers', async ({ request }) => {
    test.skip(isDevServer, 'dev server relaxes CSP for hot reload');
    const res = await request.get('/');
    const h = res.headers();
    expect(h['content-security-policy']).toMatch(
      /script-src 'nonce-[a-z0-9]+' 'strict-dynamic'/
    );
    expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(h['content-security-policy']).toContain("object-src 'none'");
    expect(h['x-frame-options']).toBe('DENY');
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['referrer-policy']).toBeTruthy();
    expect(h['permissions-policy']).toContain('camera=()');
  });

  test('each response gets a fresh CSP nonce', async ({ request }) => {
    test.skip(isDevServer, 'dev server relaxes CSP for hot reload');
    const nonce = async () =>
      /nonce-([a-z0-9]+)/.exec(
        (await request.get('/privacy')).headers()['content-security-policy']
      )[1];
    expect(await nonce()).not.toBe(await nonce());
  });

  test('revalidate webhook rejects unsigned and forged calls', async ({ request }) => {
    expect((await request.post('/api/revalidate', { data: '{}' })).status()).toBe(401);
    const forged = await request.post('/api/revalidate', {
      data: '{}',
      headers: {
        'X-PA-Timestamp': String(Math.floor(Date.now() / 1000)),
        'X-PA-Signature': 'sha256=' + 'a'.repeat(64),
      },
    });
    expect(forged.status()).toBe(401);
    expect((await request.get('/api/revalidate')).status()).toBe(405);
  });

  test('path traversal and script injection in slugs are rejected', async ({
    request,
  }) => {
    for (const path of [
      '/projects/..%2f..%2fetc%2fpasswd',
      '/insights/%3Cscript%3E',
      '/projects/UPPER',
    ]) {
      expect((await request.get(path)).status()).toBe(404);
    }
  });

  test('reflected XSS via query string is escaped', async ({ page }) => {
    await page.goto(
      '/contact?type=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E&quiz=%3Cscript%3Ealert(2)%3C/script%3E'
    );
    let dialog = false;
    page.on('dialog', d => {
      dialog = true;
      d.dismiss();
    });
    await page.waitForTimeout(800);
    expect(dialog).toBe(false);
    expect(await page.locator('img[src="x"]').count()).toBe(0);
  });
});

test.describe('bot attacks on the lead form', () => {
  // In production Cloudflare sets CF-Connecting-IP; locally we set it to simulate distinct attackers.
  const attacker = () => `198.51.100.${Math.floor(Math.random() * 250) + 1}`;
  const form = (extra = {}) => ({
    name: 'Bot',
    email: 'bot@example.com',
    message: 'Automated message that is long enough to pass validation checks.',
    consent: 'on',
    ...extra,
  });

  test('a scripted POST without the signed timer is refused', async ({
    request,
  }, info) => {
    test.skip(info.project.name !== 'desktop');
    const res = await request.post('/contact?_data=routes/contact/route', {
      form: form(),
      headers: { 'CF-Connecting-IP': attacker() },
      maxRedirects: 0,
    });
    expect([400, 403]).toContain(res.status());
  });

  test('a forged timer token is refused', async ({ request }, info) => {
    test.skip(info.project.name !== 'desktop');
    const res = await request.post('/contact', {
      form: form({ t: `${Date.now() - 60_000}.${'0'.repeat(64)}` }),
      headers: { 'CF-Connecting-IP': attacker() },
    });
    expect(res.status()).toBe(400);
  });

  test('flooding from one IP is rate-limited', async ({ request }, info) => {
    test.skip(info.project.name !== 'desktop');
    const ip = attacker();
    const statuses = [];
    for (let i = 0; i < 8; i++) {
      statuses.push(
        (
          await request.post('/contact', {
            form: form(),
            headers: { 'CF-Connecting-IP': ip },
          })
        ).status()
      );
    }
    expect(statuses).toContain(429);
  });

  test('oversized payloads are rejected', async ({ request }, info) => {
    test.skip(info.project.name !== 'desktop');
    const res = await request.post('/contact', {
      form: form({ message: 'x'.repeat(40_000) }),
      headers: { 'CF-Connecting-IP': attacker() },
    });
    expect(res.status()).toBe(413);
  });
});

test('SEO files are valid and complete', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('<urlset');
  for (const path of [
    '/projects/headless-pwa-lab-equipment',
    '/insights/agentic-ai-ecommerce-where-it-pays-off',
    '/privacy',
    '/contact',
  ]) {
    expect(sitemap).toContain(path);
  }
  expect(await (await request.get('/rss.xml')).text()).toContain('<rss');
  expect(await (await request.get('/llms.txt')).text()).toContain('## Client stores');
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest.icons.length).toBeGreaterThan(1);
});

test('homepage exposes structured data for search engines', async ({ page }) => {
  await page.goto('/');
  const types = await page.$$eval('script[type="application/ld+json"]', nodes =>
    nodes.flatMap(n => (JSON.parse(n.textContent)['@graph'] || []).map(x => x['@type']))
  );
  for (const type of ['WebSite', 'Person', 'Organization']) expect(types).toContain(type);
  // FAQ markup lives where the FAQ is shown: the about page.
  expect(types).not.toContain('FAQPage');
  await page.goto('/about');
  const aboutTypes = await page.$$eval('script[type="application/ld+json"]', nodes =>
    nodes.flatMap(n => (JSON.parse(n.textContent)['@graph'] || []).map(x => x['@type']))
  );
  expect(aboutTypes).toContain('FAQPage');
});

test('homepage banner: giant first name, portrait, latest project and contact cards', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  const hero = page.locator('#intro');
  const h1 = hero.getByRole('heading', { level: 1 });
  // Screen readers and search engines get the full name and promise, not just the big letters.
  await expect(h1).toHaveText(/prince antil.*reimagined with ai/i);
  await expect(hero.locator('[data-giant]')).toHaveText('Prince');
  await expect(hero.locator('[data-giant]')).toHaveCSS('text-transform', 'uppercase');
  const portrait = hero.locator('img[data-portrait]');
  await expect(portrait).toHaveAttribute('fetchpriority', 'high');
  await expect(portrait).toHaveAttribute('alt', /prince antil/i);
  if (isMobile) {
    // Phones hide the banner cards; the menu bar keeps a compact "Let's talk" arrow on the first screen.
    const cta = page.getByRole('banner').getByRole('link', { name: /let's talk$/i });
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAttribute('href', '/contact');
  } else {
    await expect(hero.getByRole('link', { name: /let's talk|taking on/i })).toHaveAttribute('href', '/contact');
    await expect(hero.getByRole('link', { name: /latest project/i })).toHaveAttribute('href', '/work');
  }
  // Black & white: the portrait has no colour in it.
  expect(await portrait.evaluate(img => getComputedStyle(img).filter)).toMatch(/grayscale|none/);
});

test('a light-mode visitor never sees the dark theme flash in after load', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript(() => {
    window.__themes = [];
    new MutationObserver(() => window.__themes.push(document.body.dataset.theme)).observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ['data-theme'],
    });
  });
  await page.goto('/labs');
  await page.waitForLoadState('networkidle');
  expect(await page.evaluate(() => window.__themes)).not.toContain('dark');
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'light');
});

test('the hero project card loads a card-sized screenshot, not the full-width one', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'device pixel ratio 1 gives a fixed expectation');
  await page.goto('/');
  const img = page.locator('a[href="/work"] img').first();
  await expect(img).toHaveJSProperty('complete', true);
  expect(await img.evaluate(el => el.currentSrc)).toMatch(/-720\.webp$/);
});

test('footer profile links declare they belong to the site owner (rel=me)', async ({ page }) => {
  await page.goto('/');
  const linkedin = page.getByRole('contentinfo').getByRole('link', { name: /LinkedIn/ }).first();
  await expect(linkedin).toHaveAttribute('rel', /\bme\b/);
  await expect(linkedin).toHaveAttribute('rel', /noopener/);
});

test('articles offer the device share sheet where the browser supports it', async ({ page }) => {
  await page.addInitScript(() => {
    window.__shared = [];
    navigator.share = data => {
      window.__shared.push(data);
      return Promise.resolve();
    };
  });
  await page.goto('/insights/agentic-ai-ecommerce-where-it-pays-off');
  await page.getByRole('button', { name: 'Share via your device' }).click();
  const [shared] = await page.evaluate(() => window.__shared);
  expect(shared.url).toMatch(/\/insights\/agentic-ai-ecommerce-where-it-pays-off$/);
  expect(shared.title).toBeTruthy();
});

test('every inner page template publishes breadcrumb structured data', async ({ request }) => {
  const pages = ['/services', '/ai', '/work', '/labs', '/about', '/certifications', '/contact', '/insights', '/insights/agentic-ai-ecommerce-where-it-pays-off', '/projects/nikarch-architecture-studio', '/privacy', '/accessibility'];
  for (const path of pages) {
    const html = await (await request.get(path)).text();
    const types = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .flatMap(([, json]) => JSON.parse(json)['@graph'] ?? [])
      .map(node => node['@type']);
    expect(types, path).toContain('BreadcrumbList');
  }
});

test('accessibility statement is published and linked from every footer', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Accessibility' }).click();
  await expect(page).toHaveURL(/\/accessibility$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/accessibility statement/i);
  await expect(page.getByText(/WCAG\)? 2\.2/).first()).toBeVisible();
  await expect(page.getByRole('main').getByRole('link', { name: /contact/i }).first()).toHaveAttribute('href', '/contact');
});

test('one control pauses every moving part of the homepage banner (WCAG 2.2.2)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.waitForLoadState('networkidle'); // the button works once React has hydrated
  const toggle = page.getByRole('button', { name: 'Pause animations' });
  await toggle.click();
  await expect(page.getByRole('button', { name: 'Play animations' })).toHaveAttribute('aria-pressed', 'true');

  const playState = selector => page.locator(selector).first().evaluate(el => getComputedStyle(el).animationPlayState);
  await expect.poll(() => playState('[class*="_ticker_"] [class*="_track_"]')).toBe('paused');
  await expect.poll(() => playState('#intro [class*="_live_"]')).toBe('paused');

  // The latest-project card is hidden on narrow screens; where it shows, it must stop rotating.
  const latest = page.getByRole('link', { name: /latest project/i });
  if (await latest.isVisible()) {
    const before = await latest.textContent();
    await page.waitForTimeout(4000); // longer than one 3.2 s rotation
    expect(await latest.textContent()).toBe(before);
  }
});

test('scroll-to-top button appears after scrolling and returns to the top', async ({
  page,
}) => {
  await page.goto('/');
  const button = page.getByRole('button', { name: /back to top|scroll to top/i });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
  await expect(button).toBeVisible();
  await button.click();
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 })
    .toBeLessThan(10);
});

test('homepage is about Prince: intro, journey, work and recommendations', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(() => ({
    sections: [...document.querySelectorAll('main section[id]')].map(el => el.id),
    // Recommendations are folded in a carousel, so they don't make the page longer to read.
    text:
      document.querySelector('main').innerText.length - document.querySelector('#testimonials').innerText.length,
    smallCards: document.querySelectorAll('#work a[class*="_moreCard_"]').length,
    links: [...document.querySelectorAll('main a')].map(a => a.getAttribute('href')),
  }));
  // Services, AI, labs, process and LinkedIn notes live on their own pages.
  expect(result.sections).toEqual([
    'intro',
    'journey',
    'work',
    'clients',
    'certifications',
    'testimonials',
    'about',
    'why',
    'cta',
  ]);
  expect(result.smallCards).toBe(3); // one row above "Industries I’ve built for"
  // Before the redesign the homepage had 20,629 characters of text.
  expect(result.text).toBeLessThan(20629 * 0.6);
  for (const href of ['/work', '/about', '/certifications', '/contact']) expect(result.links).toContain(href);
});

test('menu marks the current page', async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop menu');
  await page.goto('/services');
  const nav = page.locator('header nav');
  await expect(nav.locator('a[aria-current="page"]')).toHaveCount(1);
  await expect(nav.locator('a[aria-current="page"]')).toHaveAttribute('href', '/services');
  const hrefs = await nav.locator('a').evaluateAll(els => els.map(e => e.getAttribute('href')));
  expect(hrefs).toEqual(['/work', '/services', '/ai', '/about', '/insights', '/contact']);
  await expect(nav.locator('a').first()).toHaveText(/^projects/i);
  await expect(page.getByRole('banner').getByRole('link', { name: /let's talk$/i })).toHaveAttribute('href', '/contact');
});

test('header logo is the pa seal with the full name', async ({ page }) => {
  await page.goto('/');
  const logo = page.getByRole('banner').getByRole('link', { name: /home/i });
  await expect(logo.locator('[data-seal]')).toHaveText('pa');
  await expect(logo.locator('[class*="wordmark"]')).toHaveText(/prince antil/i);
});

test('sections are flat and alternate', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(() => {
    const sections = [...document.querySelectorAll('main section[id]')].filter(el => el.id !== 'intro');
    return {
      decorated: sections
        .filter(el =>
          ['::before', '::after'].some(pseudo => getComputedStyle(el, pseudo).backgroundImage !== 'none')
        )
        .map(el => el.id),
      tones: sections.map(el => el.dataset.tone),
    };
  });
  expect(result.decorated).toEqual([]);
  expect(result.tones.length).toBeGreaterThan(1);
  result.tones.forEach((tone, index) => expect(tone).toBe(index % 2 === 0 ? 'raised' : 'base'));
});

const DEDICATED = ['/services', '/ai', '/work', '/labs', '/about', '/insights'];

test('dedicated pages render with their own SEO', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one device is enough');
  const titles = new Set();
  for (const path of DEDICATED) {
    const response = await page.goto(path);
    expect(response.status(), path).toBe(200);
    await expect(page.locator('h1'), path).toHaveCount(1);
    titles.add(await page.title());
    await expect(page.locator('link[rel="canonical"]'), path).toHaveAttribute('href', new RegExp(`${path}$`));
    const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(jsonLd.join(' '), path).toContain('BreadcrumbList');
  }
  expect(titles.size).toBe(DEDICATED.length);
});

test('old article URLs redirect permanently to insights', async ({ request }) => {
  const res = await request.get('/articles/agentic-ai-ecommerce-where-it-pays-off?ref=x', {
    maxRedirects: 0,
  });
  expect(res.status()).toBe(301);
  expect(res.headers().location).toMatch(/\/insights\/agentic-ai-ecommerce-where-it-pays-off\?ref=x$/);
  const index = await request.get('/articles', { maxRedirects: 0 });
  expect(index.status()).toBe(301);
  expect(index.headers().location).toMatch(/\/insights$/);
});

test('dedicated pages work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/services');
  expect(await page.locator('#services article').count()).toBeGreaterThanOrEqual(6);
  await context.close();
});

test('a CMS page cannot shadow a dedicated page', async ({ page }) => {
  await page.goto('/about');
  await expect(page.locator('#about')).toBeVisible();
});

test('the lead section of a page is fully visible on arrival, not mid-fade', async ({ page }) => {
  for (const path of ['/about', '/services']) {
    await page.goto(path);
    const faded = await page.evaluate(() => {
      const lead = document.querySelector('main section[id]');
      const opacity = el => {
        let value = 1;
        for (let node = el; node && node !== document.body; node = node.parentElement)
          value *= Number(getComputedStyle(node).opacity);
        return value;
      };
      return [...lead.querySelectorAll('p, h1, h2, h3')]
        .filter(el => el.getBoundingClientRect().top < innerHeight && opacity(el) < 0.99)
        .map(el => el.textContent.trim().slice(0, 40));
    });
    expect(faded, path).toEqual([]);
  }
});

test('links with a spoken label include their visible text (voice control can say what it sees)', async ({
  page,
}) => {
  for (const path of ['/', '/work', '/contact']) {
    await page.goto(path);
    const mismatches = await page.$$eval('a[aria-label], button[aria-label]', els =>
      els
        .filter(el => el.checkVisibility?.() ?? true)
        .map(el => {
          const words = s => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
          const label = words(el.getAttribute('aria-label'));
          const lines = el.innerText.split('\n').map(words).filter(Boolean);
          // A short link must contain all its text. A whole-card link must contain the words
          // people would say to click it: its button text (last line) and its first line.
          const needed = lines.length > 2 ? [lines[0], lines.at(-1)] : [lines.join(' ')];
          return needed.every(part => !part || label.includes(part))
            ? null
            : `${el.getAttribute('aria-label')} ≠ ${el.innerText}`;
        })
        .filter(Boolean)
    );
    expect(mismatches, path).toEqual([]);
  }
});

test('@regression images that load before JavaScript starts are still revealed', async ({ page }) => {
  // The <img> is in the server HTML, so it can finish loading before React attaches onLoad.
  let release;
  const gate = new Promise(resolve => (release = resolve));
  await page.route(/\/assets\/.*\.js$/, async route => {
    await gate;
    await route.continue();
  });
  await page.goto('/work', { waitUntil: 'commit' });
  await page.waitForSelector('img[data-loaded]', { state: 'attached' });
  // Scroll the cards into view so their lazy images load while scripts are still held.
  await page.evaluate(() => document.querySelector('img[data-loaded]').scrollIntoView({ block: 'center' }));
  await page.waitForFunction(() =>
    [...document.querySelectorAll('img[data-loaded]')].some(img => img.complete && img.naturalWidth > 0)
  );
  release();
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.querySelectorAll('img[data-loaded]')]
          .filter(img => img.complete && img.naturalWidth > 0)
          .every(img => img.dataset.loaded === 'true')
      )
    , { timeout: 10_000 })
    .toBe(true);
});

test('LinkedIn recommendations carousel moves one card at a time with its buttons', async ({ page }) => {
  await page.goto('/');
  const carousel = page.getByRole('region', { name: 'LinkedIn recommendations', exact: true });
  await carousel.scrollIntoViewIfNeeded();
  const prev = carousel.getByRole('button', { name: 'Previous recommendation' });
  const next = carousel.getByRole('button', { name: 'Next recommendation' });
  await expect(prev).toBeDisabled();
  await expect(carousel.getByText('1 of 11', { exact: true }).first()).toBeVisible();
  await next.click();
  await expect(prev).toBeEnabled();
  await expect(carousel.locator('p[aria-live]')).toHaveText('2 of 11');
  await prev.click();
  await expect(carousel.locator('p[aria-live]')).toHaveText('1 of 11');
  // At the far end the counter reaches the last card, however many fit side by side.
  for (let i = 0; i < 11 && (await next.isEnabled()); i++) {
    const before = await carousel.locator('p[aria-live]').textContent();
    await next.click();
    await expect(carousel.locator('p[aria-live]')).not.toHaveText(before);
    await page.waitForTimeout(500); // let the smooth scroll settle
  }
  await expect(carousel.locator('p[aria-live]')).toHaveText('11 of 11');
  const more = carousel.getByRole('button', { name: 'Read more' }).first();
  await more.click();
  await expect(carousel.getByRole('button', { name: 'Show less' }).first()).toHaveAttribute('aria-expanded', 'true');
});

test('recommendations move by themselves on the homepage until paused (WCAG 2.2.2)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const carousel = page.getByRole('region', { name: 'LinkedIn recommendations', exact: true });
  const count = carousel.locator('p[aria-live]');
  await count.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await expect(count).toHaveText('2 of 11', { timeout: 12_000 });
  await carousel.getByRole('button', { name: 'Pause recommendations' }).click();
  await expect(count).toHaveAttribute('aria-live', 'polite');
  const paused = await count.textContent();
  await page.waitForTimeout(6000); // longer than one 5 s turn
  expect(await count.textContent()).toBe(paused);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(carousel.getByRole('button', { name: 'Play recommendations' })).toBeVisible();
});

test('the résumé on the about page fills in as the visitor scrolls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/about');
  const line = page.locator('[class*="_timeline_"]').first();
  const filled = () => line.evaluate(el => new DOMMatrix(getComputedStyle(el, '::after').transform).d);
  expect(await filled()).toBeLessThan(0.1);
  await line.locator('li').last().evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await expect.poll(filled).toBeGreaterThan(0.6);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(filled).toBe(1);
});

test('contact form: choices have room under their question and the consent box is visible', async ({ page }) => {
  await page.goto('/contact');
  const gaps = await page.locator('fieldset').evaluateAll(sets =>
    sets.map(set => set.children[1].getBoundingClientRect().top - set.querySelector('legend').getBoundingClientRect().bottom)
  );
  expect(gaps.length).toBeGreaterThan(0);
  for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(12);
  expect(await page.locator('[name="consent"]').evaluate(el => getComputedStyle(el).appearance)).not.toBe('none');
});

test('work page filters case studies by platform', async ({ page }) => {
  await page.goto('/work');
  const group = page.getByRole('group', { name: 'Filter case studies by platform' });
  const all = group.getByRole('button', { name: /^All/ });
  await expect(all).toHaveAttribute('aria-pressed', 'true');
  const studies = page.locator('#work a[href^="/projects/"]');
  const total = await studies.count();
  const bigcommerce = group.getByRole('button', { name: /^BigCommerce/ });
  const expected = Number(await bigcommerce.locator('span').textContent());
  await bigcommerce.click();
  await expect(bigcommerce).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#work').getByText(/^Showing \d+ case stud/)).toHaveText(`Showing ${expected} case ${expected === 1 ? 'study' : 'studies'}`);
  expect(await studies.count()).toBeLessThan(total);
  await all.click();
  await expect(studies).toHaveCount(total);
});

test('the journey title stays on one line, down to the smallest phones', async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const { lines, right } = await page.locator('#journey-title').evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return {
        lines: Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)),
        right: range.getBoundingClientRect().right,
      };
    });
    expect(lines, `${width}px`).toBe(1);
    expect(right, `${width}px`).toBeLessThanOrEqual(width);
  }
});

test('the journey road is drawn as the visitor scrolls, and is complete with reduced motion', async ({ page }) => {
  const offset = () =>
    page.locator('#journey [class*="_drawn_"]').evaluate(el => parseFloat(getComputedStyle(el).strokeDashoffset) || 0);
  const scrollTo = place =>
    page.locator('#journey [data-pin]')[place]().evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await scrollTo('first');
  await expect.poll(offset).toBeGreaterThan(0.7);
  await scrollTo('last');
  await expect.poll(offset).toBeLessThan(0.1);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await scrollTo('first');
  await expect.poll(offset).toBe(0);
});
