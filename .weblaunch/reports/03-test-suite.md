# 03 · Test suite — report

- **Site:** princeantil.com (local production build on Node, `http://localhost:8790`; links checked on https://princeantil.com, read-only)
- **Run:** 2026-12-23 · branch `weblaunch-test-suite`
- **Status:** passed-with-backlog
- **Exit gate:** met. Every route, form, endpoint and journey has a covering test. The whole suite was green on 3 consecutive runs (unit 143/143; e2e 178 passed, 17 skipped with stated reasons). Smoke runs against any `E2E_BASE_URL`. CI wired; `TESTING.md` and `UAT.md` written.

## Summary

The project already had a strong suite: 137 Vitest unit and integration tests and a 32-test Playwright e2e file covering every page, both forms, the security headers, the webhook, bot attacks on the lead form and SEO files, on desktop, iPad and phone. This run added:
- a read-only `@smoke` suite that is safe on production
- an axe accessibility scan of every page template on every device
- unit tests for the security headers and theme cookie, which had 0 % coverage before
- `@regression` tags on the bugs fixed in this pipeline
- coverage reporting
- e2e and nightly production smoke jobs in CI
- `TESTING.md` and `tests/uat/UAT.md`

The new axe scan found one real accessibility bug, now fixed: the FAQ "Ask me directly" link was shown by colour alone. A live link check found no broken links. Firefox/WebKit runs and visual regression baselines are in the backlog.

## Test matrix

| Area | Unit / integration | E2E (site.spec) | Smoke | a11y |
|---|---|---|---|---|
| Home `/` | `content.test`, `december-updates.test` | banner, sections, scroll-to-top, structured data, no overflow | ✓ | ✓ |
| Services, Work, Labs, About, Certifications, AI, Privacy | `december-updates.test` (certifications) | renders + own SEO + works without JS | ✓ | ✓ |
| AI readiness quiz | `ai-readiness` logic tests | score + prefilled contact link | ✓ | ✓ |
| Insights index + article | `seed-adapter`, `rich-text` | topic filter, table of contents, old `/articles` 301 | ✓ (index) | ✓ |
| Project detail `/projects/:slug` | `seed-adapter` | showcase links open safely | — | ✓ |
| CMS page `/:slug` | `cms.test` | cannot shadow a dedicated page | — | — |
| 404 | — | real 404 with helpful links | — | ✓ |
| Contact form (lead) | `leads.test` (validation, HMAC forward, queue, retry, no PII logging), `lead-validation.test` | inline errors, real submission, scripted/forged/flood/oversize rejected | CTA reaches form | ✓ |
| Theme form (`/api/set-theme`) | `theme` cookie tests | applies, persists, survives reload | — | — |
| `/api/revalidate` webhook | `revalidate.test` (signature, window, flush) | unsigned and forged calls rejected | — | — |
| Feeds: sitemap, robots, RSS, llms.txt, manifest | `feeds.test` | valid and complete | sitemap + robots | — |
| Security headers / CSP nonce | `headers.test` (new) | strict headers, fresh nonce per response | — | — |
| Node server (`server.js`, `/healthz`, KV, proxy IP) | `node-server.test` | — | healthz | — |
| WordPress plugin (`pa-headless`) | — (PHP; `php -l` only) | — | — | — |

There are no user accounts or roles; every visitor is a guest. The WordPress admin is tested by WordPress itself.

## Results

| Layer | Tests | Result | Evidence |
|---|---|---|---|
| Unit + integration (Vitest) | 143 | 143/143 ×3 runs | `npx vitest run` |
| Coverage, `app/lib` + `server` | — | 80.7 % lines before the new tests | `evidence/test-suite/coverage/` |
| E2E + smoke + a11y (Playwright, 3 devices) | 195 | 178 passed + 17 skipped, ×3 consecutive runs | `evidence/test-suite/e2e-run{1,2,3}.log`, `.junit.xml` |
| Links (linkinator, live site) | 150 links | 0 broken | `evidence/test-suite/linkinator.json` |

## Checklist verdicts

| # | Check | Verdict | Evidence |
|---|---|---|---|
| 1 | Unit | PASS | 143 tests. Validators, KV, HMAC, rate limit, seed adapter, rich text, layout, image helpers. Edge cases: empty and oversized bodies, unicode names, expired timestamps |
| 2 | Component | PASS | `december-updates.test.jsx` (Testing Library): hero résumé link, certifications page, footer link, LinkedIn section |
| 3 | Integration | PASS | `leads.test` (lead → queue → WordPress forward with mocked `fetch`), `revalidate.test` (webhook → cache flush), `node-server.test` (real HTTP server + real file KV). No database; KV is in memory or a temp file |
| 4 | API | PASS | Revalidate: 401 unsigned, 401 forged, 401 old timestamp, 429 flood. Contact action: 400 validation, 413 oversize, 429 flood, 403 forged timer. No IDOR surface (no user data is readable) |
| 5 | E2E critical journeys | PASS | Enquiry, AI readiness, showcase, insights, résumé, theme, mobile menu (`UAT.md` maps each) |
| 6 | Forms | PASS | Contact: required fields, email format, inline errors before sending, server-side checks via `request` (scripted POST refused), honeypot + signed timer, Turnstile when configured, oversize payload, XSS escaped, lead stored (queued) and forwarded (mocked). Theme form: cookie set and validated. No file uploads |
| 7 | Smoke | FIXED | New `tests/e2e/smoke.spec.js` (`@smoke`, read-only): 11 pages with no console errors or 4xx, healthz, résumé, sitemap, robots, primary CTA. Runs against any `E2E_BASE_URL` |
| 8 | Sanity | PASS | After each fix: touched area + neighbours (FAQ link → home a11y + home e2e; robots → feeds tests) |
| 9 | Regression | FIXED | Full suite in CI; `@regression` tags on the lead-loss fix and the `require()` crash test |
| 10 | Cross-browser / device | PASS (partial) | Chrome on desktop 1440, iPad 810, Pixel 7 412. Firefox and WebKit not run: their browsers need a download (backlog) |
| 11 | Visual regression | BLOCKED | Screenshot baselines differ between macOS and the Linux CI runner. They need generating in CI first (backlog) |
| 12 | Accessibility in E2E | FIXED | New `a11y.spec.js`: 14 templates × 3 devices, WCAG 2.2 AA tags. Found `link-in-text-block` on `/about` FAQ; fixed by underlining `.inlineLink` (`app/routes/home/sections.module.css:84`) |
| 13 | Links & assets | PASS | linkinator: 150 links on the live site, 0 broken (LinkedIn skipped; it blocks bots). Smoke checks for 4xx same-origin assets |
| 14 | Error & resilience | PASS | 404 is branded with links (e2e). A CMS outage falls back to seed (`cms.test`). A failed lead forward is queued for retry (`leads.test`). Pages work without JavaScript (e2e). Slow-3G behaviour goes to performance-suite |
| 15 | Security tests | PASS | Path traversal and script injection in slugs, reflected XSS via query string, forged webhook, forged form timer, rate limit, CSP nonce freshness (all e2e) |
| 16 | Performance budgets | N/A (performance-suite, skill 05, sets the budgets) | — |
| 17 | UAT | FIXED | `tests/uat/UAT.md`: 14 scenarios across 3 personas, each mapped to a test, plus a manual sign-off list for Prince |
| 18 | Test data & environments | FIXED | Seed content in `seed.json`; `memoryKV` + `SECRET` helpers; reset by deleting `KV_FILE` (documented in `TESTING.md`) |

## Flaky tests found and fixed

| Symptom | Cause | Fix |
|---|---|---|
| 3 lead-form tests failed with `429` on the 3rd back-to-back run | The rate limit (20 enquiries per visitor per day) correctly carried over between runs against one server | Each run now starts with an empty `KV_FILE`, as CI does; documented in `TESTING.md` |
| iPad homepage timed out twice (once in axe, once in `page.goto`) | 5 parallel Chrome workers starved the emulated iPad. Run alone it passed 15/15, and a `/healthz` probe every 0.5 s never saw a reply over 1 s, so the server was not stalling | Workers capped at 3 locally and 2 in CI (`playwright.config.js`); axe tests get a 120 s limit and skip the WebGL canvas |

## Changes made

| File | Change | Why |
|---|---|---|
| `tests/e2e/smoke.spec.js` | New `@smoke` suite | Post-deploy check, safe on production |
| `tests/e2e/a11y.spec.js` | New axe scan of every template | Accessibility regression gate |
| `tests/unit/headers.test.js` | CSP, HSTS, dev relaxation, theme cookie | These modules had 0 % coverage |
| `app/routes/home/sections.module.css` | Underline `.inlineLink` | WCAG 1.4.1: link was told apart by colour only |
| `tests/unit/leads.test.js`, `node-server.test.js` | `@regression` tags | Pin WebLaunch bug fixes |
| `.github/workflows/ci.yml` | Coverage step, `e2e` job against a production build (traces on failure), nightly production `@smoke` | CI was unit-only |
| `package.json` | dev: `@axe-core/playwright`, `@vitest/coverage-v8` | a11y + coverage |
| `playwright.config.js` | `workers: CI ? 2 : 3` | Remove CPU-starvation flake |
| `TESTING.md`, `tests/uat/UAT.md` | New | How to run each layer; acceptance scenarios |

## Backlog

| Item | Severity | Reason not fixed | Owner | Next step |
|---|---|---|---|---|
| Firefox and WebKit projects | Low | `npx playwright install firefox webkit` downloads about 200 MB of browsers; needs approval | dev | Install, add the projects to `playwright.config.js`, run in the nightly job |
| Visual regression baselines | Low | Baselines must come from the Linux CI runner | dev | Add a `toHaveScreenshot` spec; generate baselines with `--update-snapshots` in CI |
| WordPress plugin PHP tests | Low | No PHP test harness in the repo | dev | Add PHPUnit with WP test library for `leads.php` HMAC and replay checks |

## Regression check

- Build: OK · Lint: OK · Unit: 143/143 (×3) · E2E: 178 passed, 17 skipped (×3, fresh server each run, 0 slow health probes)
