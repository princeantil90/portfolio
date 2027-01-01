// The opening animation of the menu logo (app/layouts/navbar): it never hides the page or takes a tap.
import { expect, test } from '@playwright/test';

/** Holds the logo's opening animation at a moment, in milliseconds. */
const holdAt = (page, time) =>
  page.locator('[data-seal]').evaluate((seal, at) => {
    seal.getAnimations({ subtree: true }).forEach(animation => {
      animation.pause();
      animation.currentTime = at;
    });
    const { left, top, width, height } = seal.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    return {
      width,
      offX: Math.abs(x - innerWidth / 2),
      offY: Math.abs(y - innerHeight / 2),
      takesTaps: document.elementFromPoint(x, y)?.closest('a')?.contains(seal) ?? false,
    };
  }, time);

test('the logo lands in the middle of the screen, then rests in the menu bar', async ({ page }) => {
  await page.goto('/');
  const middle = await holdAt(page, 539);
  expect(middle.width).toBeGreaterThan(120);
  expect(middle.offX).toBeLessThan(12); // Half a scroll bar.
  expect(middle.offY).toBeLessThan(4);
  expect(middle.takesTaps).toBe(false);

  const resting = await holdAt(page, 1200);
  expect(resting.width).toBeCloseTo(34, 0);
  expect(resting.takesTaps).toBe(true);
});

test('it does not play again when moving between pages', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-seal]').evaluate(async seal => {
    await Promise.all(seal.getAnimations({ subtree: true }).map(animation => animation.finished));
    window.__introAgain = 0;
    document.addEventListener('animationstart', event => {
      if (event.target.matches('[data-seal]')) window.__introAgain += 1;
    });
  });
  await page.getByRole('link', { name: /let.?s talk/i }).first().click();
  await expect(page).toHaveURL(/\/contact/);
  await expect(page.getByRole('textbox', { name: /email/i })).toBeVisible();
  expect(await page.evaluate(() => window.__introAgain)).toBe(0);
});

test('with reduced motion the logo stays in the menu bar', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/');
  const running = await page.locator('[data-seal]').evaluate(seal => getComputedStyle(seal).animationName);
  expect(running).toBe('none');
  await context.close();
});
