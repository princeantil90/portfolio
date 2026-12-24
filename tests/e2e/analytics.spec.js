import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * Consent and tag behaviour. Needs a server started with a GA4 ID, e.g.
 *   GA4_ID=G-TEST0000 META_PIXEL_ID=123456789012345 LINKEDIN_PARTNER_ID=1234567 \
 *   LINKEDIN_CONVERSION_ID=7654321 PORT=8791 node server.js
 *   E2E_ANALYTICS=1 E2E_BASE_URL=http://localhost:8791 npx playwright test tests/e2e/analytics.spec.js
 * Google, Meta, LinkedIn and Clarity scripts are stubbed, so nothing is sent anywhere; the tests
 * read window.dataLayer and the pixel queues.
 */
test.skip(!process.env.E2E_ANALYTICS, 'needs a server with GA4_ID set (see file header)');

const GA4 = process.env.E2E_GA4_ID || 'G-TEST0000';

/** gtag() pushes `arguments` objects; turn every entry into a plain array or object. */
const readDataLayer = page =>
  page.evaluate(() =>
    (window.dataLayer ?? []).map(entry =>
      entry && typeof entry === 'object' && 'length' in entry ? Array.from(entry) : entry
    )
  );
const events = async (page, name) =>
  (await readDataLayer(page)).filter(e => (Array.isArray(e) && e[0] === 'event' && e[1] === name) || e?.event === name);

let tagRequests;
test.beforeEach(async ({ page }) => {
  tagRequests = [];
  await page.route(/googletagmanager\.com|google-analytics\.com|connect\.facebook\.net|snap\.licdn\.com|clarity\.ms/, route => {
    tagRequests.push(route.request().url());
    return route.fulfill({ status: 200, contentType: 'text/javascript', body: '' });
  });
});

const banner = page => page.getByRole('region', { name: 'Cookie consent' });

test('nothing loads before a choice, and the banner is accessible and keyboard reachable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(banner(page)).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(tagRequests).toEqual([]);
  expect(await page.evaluate(() => document.cookie)).not.toMatch(/_ga/);

  const { violations } = await new AxeBuilder({ page }).include('aside[aria-label="Cookie consent"]').analyze();
  expect(violations.map(v => v.id)).toEqual([]);

  await banner(page).getByRole('button', { name: 'Accept' }).focus();
  await expect(banner(page).getByRole('button', { name: 'Accept' })).toBeFocused();
});

test('declining keeps every tag off, across pages', async ({ page }) => {
  await page.goto('/');
  await banner(page).getByRole('button', { name: 'Decline' }).click();
  await expect(banner(page)).toBeHidden();
  await page.getByRole('navigation').first().getByRole('link', { name: 'Projects' }).first().click();
  await page.waitForLoadState('networkidle');
  expect(tagRequests).toEqual([]);
});

test('accepting loads GA4 once and counts each page view once, including client-side navigation', async ({ page }) => {
  await page.goto('/');
  await banner(page).getByRole('button', { name: 'Accept' }).click();
  await expect.poll(() => tagRequests.filter(u => u.includes(`gtag/js?id=${GA4}`)).length).toBe(1);
  await expect.poll(async () => (await events(page, 'page_view')).length).toBe(1);

  const layer = await readDataLayer(page);
  const consent = layer.find(e => Array.isArray(e) && e[0] === 'consent' && e[1] === 'default');
  expect(consent?.[2]).toMatchObject({ ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  expect(layer.find(e => Array.isArray(e) && e[0] === 'config')).toEqual(['config', GA4, { send_page_view: false }]);

  await page.getByRole('navigation').first().getByRole('link', { name: 'Projects' }).first().click();
  await expect(page).toHaveURL(/\/work$/);
  await expect.poll(async () => (await events(page, 'page_view')).map(e => e[2].page_path)).toEqual(['/', '/work']);
  expect(tagRequests.filter(u => u.includes('gtag/js')).length).toBe(1);
});

test('@regression re-accepting in Cookie settings does not count the same page again', async ({ page }) => {
  await page.goto('/');
  await banner(page).getByRole('button', { name: 'Accept' }).click();
  await expect.poll(async () => (await events(page, 'page_view')).length).toBe(1);
  await page.getByRole('contentinfo').getByRole('button', { name: 'Cookie settings' }).click();
  await banner(page).getByRole('button', { name: 'Accept' }).click();
  await page.waitForTimeout(1500);
  expect((await events(page, 'page_view')).length).toBe(1);
});

test('the footer lets a visitor change their mind and withdraw consent', async ({ page }) => {
  await page.goto('/');
  await banner(page).getByRole('button', { name: 'Accept' }).click();
  await expect.poll(() => tagRequests.length).toBeGreaterThan(0);

  await page.getByRole('contentinfo').getByRole('button', { name: 'Cookie settings' }).click();
  await expect(banner(page)).toBeVisible();
  await banner(page).getByRole('button', { name: 'Decline' }).click();
  await page.waitForLoadState('networkidle');

  tagRequests = [];
  await page.reload();
  await page.waitForLoadState('networkidle');
  expect(tagRequests).toEqual([]);
  await expect(banner(page)).toBeHidden();
});

test('the contact form reports form_start once when a visitor begins typing', async ({ page }) => {
  await page.goto('/contact');
  await banner(page).getByRole('button', { name: 'Accept' }).click();
  await page.getByLabel(/name/i).first().fill('Test');
  await page.getByLabel(/email/i).first().fill('test@example.com');
  await expect.poll(async () => (await events(page, 'form_start')).length).toBe(1);
  expect((await events(page, 'form_start'))[0][2]).toMatchObject({ form: 'contact' });
});

test.describe('Web Vitals', () => {
  // The test fakes the visitor leaving (a synthetic visibilitychange). About 1 run in 60, Chrome
  // has not finalised LCP at that instant and only CLS/INP are sent; real page hides are not
  // affected. Retries absorb that harness race and are still reported as "flaky".
  test.describe.configure({ retries: 2 });

  test('Core Web Vitals are reported to analytics after consent', async ({ page }) => {
    await page.goto('/');
    await banner(page).getByRole('button', { name: 'Accept' }).click();
    await expect.poll(() => tagRequests.length).toBeGreaterThan(0);
    // The metrics library loads on idle after consent; hiding the page before it starts would
    // (correctly) make it skip LCP, as if the visitor had left immediately.
    await page.waitForResponse(r => /web-vitals-[\w-]+\.js/.test(r.url()), { timeout: 15_000 }).catch(() => {});
    await expect
      .poll(() => page.evaluate(() => performance.getEntriesByType('resource').some(e => /web-vitals-/.test(e.name))))
      .toBe(true);
    // Wait until the browser has an LCP candidate, so there is something to report.
    await page.evaluate(
      () =>
        new Promise(resolve => {
          new PerformanceObserver(list => list.getEntries().length && resolve()).observe({
            type: 'largest-contentful-paint',
            buffered: true,
          });
          setTimeout(resolve, 10_000);
        })
    );
    // The library registers its observers just after it downloads; give it a moment on slow devices.
    await page.waitForTimeout(1500);
    await page.mouse.click(10, 300);
    // Metrics are final when the page is hidden (tab switch, navigation away).
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect
      .poll(async () => (await events(page, 'web_vitals')).map(e => e[2].metric_name).sort())
      .toEqual(expect.arrayContaining(['CLS', 'LCP']));
    const lcp = (await events(page, 'web_vitals')).find(e => e[2].metric_name === 'LCP')[2];
    expect(lcp).toMatchObject({ metric_rating: expect.stringMatching(/good|needs-improvement|poor/) });
    expect(typeof lcp.value).toBe('number');
  });
});

test('while the banner is open, no keyboard-focused element is hidden behind it (WCAG 2.4.11)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/work');
  await expect(banner(page)).toBeVisible();
  await page.waitForLoadState('networkidle');
  const hidden = [];
  const seen = new Set();
  for (let i = 0; i < 150; i++) {
    await page.keyboard.press('Tab');
    const r = await page.evaluate(() => {
      const a = document.activeElement;
      if (!a || a === document.body) return null;
      const b = document.querySelector('aside[aria-label="Cookie consent"]');
      const ar = a.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      const covered =
        !b.contains(a) && ar.height > 0 && ar.top >= br.top && ar.bottom <= br.bottom && ar.left >= br.left && ar.right <= br.right;
      return { key: a.outerHTML.slice(0, 120), covered, label: (a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 40) };
    });
    if (!r || seen.has(r.key)) break;
    seen.add(r.key);
    if (r.covered) hidden.push(r.label);
  }
  expect(seen.size).toBeGreaterThan(20);
  expect(hidden).toEqual([]);
});

const metaCalls = page => page.evaluate(() => (window.fbq?.queue ?? []).map(args => Array.from(args)));

test('with ad pixels configured, the banner names them and they load only after consent', async ({ page }) => {
  await page.goto('/');
  await expect(banner(page)).toContainText('LinkedIn and Meta');
  await page.waitForLoadState('networkidle');
  expect(tagRequests).toEqual([]);
  await banner(page).getByRole('button', { name: 'Accept' }).click();
  await expect.poll(() => tagRequests.some(u => u.includes('fbevents.js'))).toBe(true);
  await expect.poll(() => tagRequests.some(u => u.includes('insight.min.js'))).toBe(true);
});

test('Meta gets one PageView per page, including client-side navigation', async ({ page }) => {
  await page.goto('/');
  await banner(page).getByRole('button', { name: 'Accept' }).click();
  await expect.poll(async () => (await metaCalls(page)).filter(c => c[1] === 'PageView').length).toBe(1);
  await page.getByRole('navigation').first().getByRole('link', { name: 'Projects' }).first().click();
  await expect(page).toHaveURL(/\/work$/);
  await expect.poll(async () => (await metaCalls(page)).filter(c => c[1] === 'PageView').length).toBe(2);
  expect((await metaCalls(page))[0]).toEqual(['init', '123456789012345']);
});

test('one enquiry is one lead in GA4, Meta and LinkedIn, sharing an event ID', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one real submission is enough');
  await page.goto('/contact');
  await banner(page).getByRole('button', { name: 'Accept' }).click();
  await page.getByLabel('Your name').fill('Playwright Analytics Test');
  await page.getByLabel('Work email').fill('qa@example.com');
  await page.getByLabel(/Tell me about your project/).fill('Automated analytics test of the enquiry form. Please ignore.');
  await page.getByText(/I agree to be contacted/).click();
  await page.waitForTimeout(3500); // humans take longer than the bot threshold
  await page.getByRole('button', { name: /send project details/i }).click();
  await expect(page.getByRole('status').first()).toContainText(/thank|received|touch/i, { timeout: 20_000 });

  const leads = await events(page, 'generate_lead');
  expect(leads).toHaveLength(1);
  const eventId = leads[0][2].event_id;
  expect(eventId).toMatch(/^[0-9a-f-]{36}$/);
  const metaLeads = (await metaCalls(page)).filter(c => c[1] === 'Lead');
  expect(metaLeads).toEqual([['track', 'Lead', { content_name: 'contact' }, { eventID: eventId }]]);
  const linkedin = await page.evaluate(() => (window.lintrk?.q ?? []).filter(([a]) => a === 'track'));
  expect(linkedin).toEqual([['track', { conversion_id: 7654321 }]]);
});
