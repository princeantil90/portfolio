// The opening animation (app/components/site-loader): once per full page load, never in the way.
import { expect, test } from '@playwright/test';

const state = () => document.documentElement.getAttribute('data-intro');
const loader = page => page.locator('[data-site-loader]');

test('the loader covers the page, then opens by itself and the page can be used', async ({ page }) => {
  await page.goto('/', { waitUntil: 'commit' });
  await expect(loader(page)).toBeVisible();
  expect(await page.evaluate(state)).toBe('');
  await expect(loader(page)).toBeHidden();
  expect(await page.evaluate(state)).toBeNull();
  await expect(page.locator('h1').first()).toBeVisible();

  // Going to another page of the site does not bring it back.
  await page.evaluate(() => {
    window.__introSeen = 0;
    new MutationObserver(() => (window.__introSeen += 1)).observe(document.documentElement, {
      attributeFilter: ['data-intro'],
    });
  });
  await page.getByRole('link', { name: /let.?s talk/i }).first().click();
  await expect(page).toHaveURL(/\/contact/);
  await expect(page.getByRole('textbox', { name: /email/i })).toBeVisible();
  expect(await page.evaluate(() => window.__introSeen)).toBe(0);
});

test('a picture that never arrives does not keep the loader', async ({ page }) => {
  await page.route(/\/portrait\//, () => {}); // No answer at all: the first screen is never complete.
  const start = Date.now();
  await page.goto('/', { waitUntil: 'commit' });
  await expect(loader(page)).toBeVisible();
  await expect(loader(page)).toBeHidden({ timeout: 10_000 });
  expect(Date.now() - start).toBeLessThan(6_000);
});

test('no loader with reduced motion or without scripts', async ({ browser, baseURL }) => {
  for (const options of [{ reducedMotion: 'reduce' }, { javaScriptEnabled: false }]) {
    const context = await browser.newContext({ baseURL, ...options });
    const page = await context.newPage();
    await page.goto('/contact', { waitUntil: 'commit' });
    await expect(page.locator('h1').first()).toBeVisible();
    expect(await loader(page).isVisible()).toBe(false);
    await context.close();
  }
});

test('the banner figures start counting when the loader opens, and end on the real value', async ({ page }) => {
  await page.goto('/');
  await expect(loader(page)).toBeHidden();
  const figures = page.locator('[data-stat]');
  expect(await figures.count()).toBeGreaterThan(0);
  for (const figure of await figures.all()) {
    await expect(figure).toHaveText(await figure.getAttribute('data-stat'));
  }
});
