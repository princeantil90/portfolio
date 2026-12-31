# Testing

| Layer | Tool | Where | Run |
|---|---|---|---|
| Unit + integration | Vitest | `tests/unit/` | `npm test` |
| Coverage (business logic + server) | Vitest v8 | `app/lib/**`, `server/**` | `npx vitest run --coverage --coverage.provider=v8 --coverage.include='app/lib/**' --coverage.include='server/**'` |
| End-to-end, forms, security, bot attacks, SEO | Playwright | `tests/e2e/site.spec.js` | see below |
| Accessibility (axe, WCAG 2.2 AA, serious/critical fail) | Playwright + `@axe-core/playwright` | `tests/e2e/a11y.spec.js` | see below |
| Opening animation (site loader) | Playwright | `tests/e2e/loader.spec.js` | see below |
| Smoke (`@smoke`, read-only, safe on production) | Playwright | `tests/e2e/smoke.spec.js` | `E2E_BASE_URL=https://princeantil.com npx playwright test --grep @smoke --project=desktop` |
| Links | linkinator | live site | `npx -y linkinator https://princeantil.com --recurse --skip "linkedin\.com"` |
| UAT (business acceptance) | Manual + mapped E2E | `tests/uat/UAT.md` | Walk through before each launch |

## Running the browser tests

Playwright runs three device projects: `desktop` (1440×900), `ipad` (iPad gen 7) and `phone` (Pixel 7), using the installed Google Chrome (`E2E_CHANNEL=chrome`).

Against a local production build (the setup CI uses):

```bash
npm run build
PA_SHARED_SECRET="$(openssl rand -hex 32)" PORT=8790 KV_FILE=/tmp/kv.json node server.js &
E2E_BASE_URL=http://localhost:8790 npx playwright test
```

Against the dev server (Playwright starts it on port 7777): `npx playwright test`. Tests that need a production CSP skip themselves there.

Without `PA_SHARED_SECRET` the server cannot sign form tokens or webhooks, so the forged-token and webhook tests fail by design. Always give the local server a throwaway key.

The contact form allows 20 enquiries per visitor per day, and each full run sends several. Back-to-back runs against the same server therefore end in `429` failures, which is the rate limit working. Start each run with an empty `KV_FILE` (CI does this automatically).

### Analytics and consent (`tests/e2e/analytics.spec.js`)

These need a server that has a GA4 ID, so they skip in the normal run. Use a second server:

```bash
GA4_ID=G-TEST0000 META_PIXEL_ID=123456789012345 LINKEDIN_PARTNER_ID=1234567 LINKEDIN_CONVERSION_ID=7654321 \
  PA_SHARED_SECRET="$(openssl rand -hex 32)" PORT=8791 KV_FILE=/tmp/kv-analytics.json node server.js &
E2E_ANALYTICS=1 E2E_BASE_URL=http://localhost:8791 npx playwright test tests/e2e/analytics.spec.js
```

Every tag script (Google, Meta, LinkedIn, Clarity) is stubbed in the test, so nothing leaves the machine. The tests read `window.dataLayer` and check:
- nothing loads before a choice
- Decline keeps every tag off
- Accept loads GA4 once, with one `page_view` per page
- the footer's "Cookie settings" withdraws consent
- `form_start` fires once
- `web_vitals` events are sent
- the ad pixels are named in the banner, load only after consent, and Meta gets one PageView per page
- one enquiry gives one lead in GA4, Meta and LinkedIn, all sharing an event ID

## Unit test notes

- `tests/unit/helpers.js` has an in-memory KV (`memoryKV`) and a test signing key (`SECRET`). No test calls a real network: `fetch` is injected (`fetchImpl`) and mocked.
- The `server.js starts when loaded with require()` test needs a build (`npm run build`). Without one it is skipped.
- Tests tagged `@regression` pin bugs found and fixed by WebLaunch: `npx vitest run -t @regression`.

## Intentional skips

Some e2e tests run on one device only (`test.skip(info.project.name !== 'desktop', …)`): one real form submission, the bot-attack and webhook checks, and the dedicated-page SEO check. These are server-side, so other viewports add nothing. The dark/light toggle and mobile menu tests run only where those controls exist. Every skip states its reason in the code.

## CI (`.github/workflows/ci.yml`)

- Every pull request and push to `master`: unit tests with coverage, `npm audit --audit-level=high`, lint, build, semgrep (OWASP + secrets), then the full Playwright suite against a production build. Traces upload on failure.
- Nightly: the `@smoke` suite against https://princeantil.com. If the host answers 429 (too many requests), it waits and retries; any other error fails at once.
- Daily (`security.yml`, also on demand from the Actions tab): `node scripts/security-check.mjs`, which reads the advisories each production package's maintainers publish on GitHub, then `npm audit --audit-level=moderate`.

## Test data

Content comes from `wordpress/pa-headless/seed/seed.json` (no CMS needed). Lead submissions in tests go to the local KV file and are never delivered. Delete the `KV_FILE` to reset rate limits and queued leads.
