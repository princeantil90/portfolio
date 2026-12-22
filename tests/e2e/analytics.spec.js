import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * Consent and tag behaviour. Needs a server started with a GA4 ID, e.g.
 *   GA4_ID=G-TEST0000 PORT=8791 node server.js
 *   E2E_ANALYTICS=1 E2E_BASE_URL=http://localhost:8791 npx playwright test tests/e2e/analytics.spec.js
 * Google's scripts are stubbed, so nothing is sent to Google; the test reads window.dataLayer.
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
  await page.route(/googletagmanager\.com|google-analytics\.com/, route => {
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

test('Core Web Vitals are reported to analytics after consent', async ({ page }) => {
  await page.goto('/');
  await banner(page).getByRole('button', { name: 'Accept' }).click();
  await expect.poll(() => tagRequests.length).toBeGreaterThan(0);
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
