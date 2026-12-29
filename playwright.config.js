import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT || 7777);

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 45_000,
  fullyParallel: false,
  // Each worker runs Chrome with animated pages and axe scans; 5 at once starved the emulated iPad locally.
  workers: process.env.CI ? 2 : 3,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL || `http://localhost:${PORT}`,
    // Uses the installed Google Chrome; run `npx playwright install chromium` to use bundled Chromium instead.
    channel: process.env.E2E_CHANNEL ?? 'chrome',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'ipad', use: { ...devices['iPad (gen 7)'], browserName: 'chromium', channel: process.env.E2E_CHANNEL ?? 'chrome' } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: process.env.E2E_CHANNEL ?? 'chrome' } },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: `npx react-router dev --port ${PORT}`, url: `http://localhost:${PORT}`, reuseExistingServer: true, timeout: 120_000 },
});
