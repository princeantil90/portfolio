// @smoke: read-only checks that are safe to run against production after every deploy.
//   E2E_BASE_URL=https://princeantil.com npx playwright test --grep @smoke --project=desktop
// Nothing here submits a form or writes data.
import { expect, test } from '@playwright/test';

const PAGES = ['/', '/services', '/work', '/labs', '/about', '/certifications', '/ai', '/ai-readiness', '/insights', '/contact', '/privacy'];

test.describe('@smoke', () => {
  for (const path of PAGES) {
    test(`${path} loads with no console errors and no broken same-origin requests`, async ({ page, baseURL }) => {
      const problems = [];
      const origin = new URL(baseURL).origin;
      page.on('console', msg => {
        if (msg.type() === 'error') problems.push(`console: ${msg.text()}`);
      });
      page.on('pageerror', error => problems.push(`pageerror: ${error.message}`));
      page.on('response', response => {
        const url = response.url();
        if (url.startsWith(origin) && response.status() >= 400) problems.push(`${response.status()} ${url}`);
      });

      const response = await page.goto(path, { waitUntil: 'load' });
      expect(response.status()).toBe(200);
      await expect(page.locator('h1').first()).toBeVisible();
      await page.waitForLoadState('networkidle');
      expect(problems).toEqual([]);
    });
  }

  test('health check, résumé, sitemap and robots are served', async ({ request }) => {
    const health = await request.get('/healthz');
    expect(health.status()).toBe(200);
    expect(await health.json()).toEqual({ ok: true });

    const resume = await request.get('/prince-antil-resume.pdf');
    expect(resume.status()).toBe(200);
    expect(resume.headers()['content-type']).toBe('application/pdf');

    const securityTxt = await request.get('/.well-known/security.txt');
    expect(securityTxt.status()).toBe(200);
    expect(await securityTxt.text()).toMatch(/^Contact: https:\/\//m);

    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain('/certifications');

    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    // Production lists the sitemap; local and preview hosts must block indexing instead.
    const host = new URL(robots.url()).hostname;
    const isPreview = ['localhost', '127.0.0.1'].includes(host) || host.endsWith('.pages.dev');
    expect(await robots.text()).toMatch(isPreview ? /Disallow: \/\n/ : /Sitemap: https?:\/\//);
  });

  test('primary call to action leads to the contact form', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /let.?s talk/i }).first().click();
    await expect(page).toHaveURL(/\/contact/);
    await expect(page.getByRole('textbox', { name: /email/i })).toBeVisible();
  });
});
