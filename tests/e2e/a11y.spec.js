// axe-core scan of every page template, in light and dark, on each device project. Fails on any violation.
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
  '/accessibility',
  '/this-page-does-not-exist',
];

// Every page in both themes: the site follows the OS colour scheme unless the visitor picks one.
for (const colorScheme of ['light', 'dark']) {
  for (const path of PAGES) {
    test(`${path} (${colorScheme}) has no accessibility violations`, async ({ page }) => {
      // axe walks the whole DOM; on the homepage that can exceed the default limit on emulated tablets.
      test.setTimeout(120_000);
      await page.emulateMedia({ reducedMotion: 'reduce', colorScheme });
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        // The WebGL canvas has no DOM for axe to check; its wrapper carries role="img" and a label, which axe still checks.
        .exclude('canvas')
        .analyze();
      const violations = results.violations.map(
        v => `${v.id} (${v.impact}): ${v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(' | ')}`
      );
      expect(violations).toEqual([]);
      // Landmarks axe does not check: one page footer, and it is not inside <main>.
      await expect(page.getByRole('contentinfo')).toHaveCount(1);
      await expect(page.locator('main footer')).toHaveCount(0);
    });
  }
}
