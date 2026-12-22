// axe-core scan of every page template, on each device project. Fails on serious or critical violations.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGES = [
  '/',
  '/services',
  '/work',
  '/labs',
  '/about',
  '/certifications',
  '/ai',
  '/ai-readiness',
  '/insights',
  '/insights/agentic-ai-ecommerce-where-it-pays-off',
  '/projects/nikarch-architecture-studio',
  '/contact',
  '/privacy',
  '/this-page-does-not-exist',
];

for (const path of PAGES) {
  test(`${path} has no serious or critical accessibility violations`, async ({ page }) => {
    // axe walks the whole DOM; on the homepage that can exceed the default limit on emulated tablets.
    test.setTimeout(120_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      // The WebGL canvas has no DOM for axe to check; its wrapper carries role="img" and a label, which axe still checks.
      .exclude('canvas')
      .analyze();
    const blocking = results.violations
      .filter(v => v.impact === 'serious' || v.impact === 'critical')
      .map(v => `${v.id} (${v.impact}): ${v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(' | ')}`);
    expect(blocking).toEqual([]);
  });
}
