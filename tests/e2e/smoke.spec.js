// @smoke: read-only checks that are safe to run against production after every deploy.
//   E2E_BASE_URL=https://princeantil.com npx playwright test --grep @smoke --project=desktop
// Nothing here submits a form or writes data.
import { expect, test } from '@playwright/test';

const PAGES = ['/', '/services', '/work', '/labs', '/about', '/certifications', '/ai', '/insights', '/contact', '/privacy'];

// The host's CDN sometimes answers 429 (too many requests) to GitHub's shared addresses. That says
// nothing about the site, so wait and try again. Any other error, or a 429 that stays, still fails.
const RATE_LIMIT_WAITS = (process.env.E2E_RATE_LIMIT_WAITS || '30000,60000').split(',').map(Number);
const WAIT_BUDGET = RATE_LIMIT_WAITS.reduce((total, wait) => total + wait, 0);

/** Runs `attempt` again after a pause for as long as it reports being rate limited. */
async function retryWhenRateLimited(attempt) {
  for (const wait of RATE_LIMIT_WAITS) {
    const { limited, result } = await attempt();
    if (!limited) return result;
    console.log(`rate limited (429), trying again in ${wait / 1000}s`);
    await new Promise(resolve => setTimeout(resolve, wait));
  }
  return (await attempt(true)).result;
}

/** Opens a page and returns everything that went wrong while it loaded. */
function openPage(page, path, origin) {
  return retryWhenRateLimited(async last => {
    const problems = [];
    let limited = false;
    const onConsole = msg => {
      if (msg.type() === 'error') problems.push(`console: ${msg.text()}`);
    };
    const onPageError = error => problems.push(`pageerror: ${error.message}`);
    const onResponse = response => {
      const url = response.url();
      if (!url.startsWith(origin) || response.status() < 400) return;
      if (response.status() === 429) limited = true;
      problems.push(`${response.status()} ${url}`);
    };
    page.on('console', onConsole);
    page.on('pageerror', onPageError);
    page.on('response', onResponse);
    try {
      const response = await page.goto(path, { waitUntil: 'load' });
      await page.waitForLoadState('networkidle');
      return { limited, result: { status: response.status(), problems } };
    } catch (error) {
      if (!limited || last) throw error;
      return { limited };
    } finally {
      page.off('console', onConsole);
      page.off('pageerror', onPageError);
      page.off('response', onResponse);
    }
  });
}

test.describe('@smoke', () => {
  test.describe.configure({ timeout: 45_000 + WAIT_BUDGET });

  for (const path of PAGES) {
    test(`${path} loads with no console errors and no broken same-origin requests`, async ({ page, baseURL }) => {
      const { status, problems } = await openPage(page, path, new URL(baseURL).origin);
      expect(status).toBe(200);
      await expect(page.locator('h1').first()).toBeVisible();
      expect(problems).toEqual([]);
    });
  }

  test('health check, résumé, sitemap and robots are served', async ({ request }) => {
    const get = path =>
      retryWhenRateLimited(async () => {
        const result = await request.get(path);
        return { limited: result.status() === 429, result };
      });
    const health = await get('/healthz');
    expect(health.status()).toBe(200);
    expect(await health.json()).toEqual({ ok: true });

    const resume = await get('/prince-antil-resume.pdf');
    expect(resume.status()).toBe(200);
    expect(resume.headers()['content-type']).toBe('application/pdf');

    const securityTxt = await get('/.well-known/security.txt');
    expect(securityTxt.status()).toBe(200);
    expect(await securityTxt.text()).toMatch(/^Contact: https:\/\//m);

    const sitemap = await get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain('/certifications');

    const robots = await get('/robots.txt');
    expect(robots.status()).toBe(200);
    // Production lists the sitemap; local and preview hosts must block indexing instead.
    const host = new URL(robots.url()).hostname;
    const isPreview = ['localhost', '127.0.0.1'].includes(host) || host.endsWith('.pages.dev');
    expect(await robots.text()).toMatch(isPreview ? /Disallow: \/\n/ : /Sitemap: https?:\/\//);
  });

  test('primary call to action leads to the contact form', async ({ page, baseURL }) => {
    await openPage(page, '/', new URL(baseURL).origin);
    await page.getByRole('link', { name: /let.?s talk/i }).first().click();
    await expect(page).toHaveURL(/\/contact/);
    await expect(page.getByRole('textbox', { name: /email/i })).toBeVisible();
  });
});
