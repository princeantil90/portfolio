# 01 · Code review — report

- **Site:** princeantil.com (whole repo; live site https://princeantil.com)
- **Run:** 2026-12-22 · branch `weblaunch-code-review`
- **Status:** passed-with-backlog
- **Exit gate:** met. Build, lint, typegen and 137/137 unit tests green; zero open Critical/High; all 21 items have a verdict.

## Summary

The app is in good shape: input is validated at every boundary, outbound calls have timeouts, CMS HTML is sanitised in WordPress and JSON-LD is escaped, there are no circular imports and no secrets in history or the client bundle. One **High** bug was live in production: with WordPress not configured (the current Hostinger state), every contact-form lead was acknowledged but discarded, and its full contents (name, email, message) were written to the server log. Fixed: such leads are now queued (90 days) and delivered once WordPress is connected, and lead contents are never logged. Also added a `/healthz` endpoint, a startup warning naming missing production settings, `.nvmrc`, a CI workflow, and removed an unused dependency. Dead code (15 unused files, 42 unused exports) and the 1,197-line `sections.jsx` go to the backlog.

## Architecture map

- **Entry:** `server.js` (Express, loaded by Hostinger's LiteSpeed via `require()`) → `server/app.js` (static files + headers, `/healthz`, proxy-IP handling) → React Router request handler (`build/server`). Cloudflare alternative: `functions/[[path]].js`.
- **Rendering:** `app/entry.server.jsx` (streaming SSR, per-request CSP nonce, security headers from `app/lib/headers.server.js`), `app/root.jsx` (theme, consent, analytics).
- **Routes (`app/routes.js`):** home, services, work, labs, about, certifications, ai, ai-readiness, contact (loader + lead action), insights (+ `/insights/:slug`, old `/articles` 301), projects/:slug, CMS pages (`page`), privacy, `api.revalidate` (signed webhook), `api.set-theme`, `sitemap.xml`, `robots.txt`, `rss.xml`, `llms.txt`, `manifest.webmanifest`, 404 catch-all.
- **Data:** `app/lib/cms.server.js` (WordPress `pa/v1` fetch with timeout, KV cache, seed fallback via `seed-adapter.js`), `server/kv-store.js` (file KV), `app/lib/leads.server.js` (lead pipeline), `app/lib/security.server.js` (HMAC, Turnstile, rate limit, client IP).
- **CMS:** `wordpress/pa-headless` (CPTs, settings, REST with read token, HMAC-verified lead intake with replay protection, revalidation webhooks, WP-CLI seed).
- **Tests:** Vitest unit (`tests/unit`, 137), Playwright e2e (`tests/e2e/site.spec.js`, 3 device projects).

## Checklist verdicts

| # | Check | Verdict | Evidence |
|---|---|---|---|
| 1 | Logic errors / wrong defaults | FIXED | `app/lib/leads.server.js`: no-CMS branch returned success without storing the lead (High). Test `keeps leads (and does not log them) when WordPress is not configured yet` RED→GREEN |
| 2 | Async: awaits, rejections, races | PASS | All KV/fetch calls awaited; background revalidate work wrapped in try/catch and `waitUntil` (`app/routes/api.revalidate.js:37-49`); Node `waitUntil` catches rejections (`server/app.js`) |
| 3 | Null/empty handling, dates, money | PASS | Optional chaining on CMS data throughout; dates are ISO strings compared lexically (`seed-adapter.js` sort); no money handling |
| 4 | Error handling, no stack traces to clients | PASS | Lead errors return friendly `formError` text; `handleError` in `entry.server.jsx` logs server-side only; 500 page has no stack |
| 5 | Input validation at trust boundaries | PASS | `lead-validation.js` (size caps, email, enums), body cap 20 kB (`leads.server.js:10`), slug regex on routes, PHP `PA_Leads::clean` sanitises every field |
| 6 | Data integrity: idempotency, retries | PASS | Lead forward is HMAC-signed with replay protection (`leads.php:37-60`); failed forwards queued and retried by `flushPendingLeads` |
| 7 | Secrets in code/history/bundle | PASS | History scan for hard-coded credential values: 0 matches; `grep PA_SHARED_SECRET|TURNSTILE_SECRET_KEY|CMS_READ_TOKEN build/client`: 0 files. `.npmrc` not read (hook-protected), see backlog |
| 8 | Injection / XSS / SSRF / redirects / traversal | PASS | 3 `dangerouslySetInnerHTML` sinks (semgrep): CMS HTML sanitised by `wp_kses_post` (`serializers.php:19`), JSON-LD escaped (`seo.js:238`). CMS fetch uses fixed base + `redirect: 'error'`. `insights-redirect` only targets `/insights/*` with an encoded slug. Static serving `dotfiles: 'ignore'` |
| 9 | Server-side authZ | PASS | No user auth. Protected endpoints: `api.revalidate` (HMAC + 5-min window + rate limit), WP `/leads` (HMAC + replay), WP read routes (`can_read` with token) |
| 10 | Separation of concerns, god files, cycles | FAIL (Medium, backlog) | madge: no cycles. `app/routes/home/sections.jsx` is 1,197 lines (all homepage sections) |
| 11 | Duplication, dead code, unused deps | FIXED (partial) | jscpd: 9 clones, 0.93 % duplicated. knip: unused dep `@react-router/node` removed; 15 unused files and 42 unused exports remain (backlog: deleting files needs approval) — `evidence/code-review/knip.log` |
| 12 | Naming, conventions, comments | PASS | Consistent module naming; comments explain why (e.g. `server/app.js` IP handling, `leads.server.js` silent-success rationale) |
| 13 | Config via env, validated at startup | FIXED | `server/app.js` `missingSettings()` + warning on listen in `server.js`; test `names the settings production still needs, never their values` RED→GREEN |
| 14 | Types | N/A (JavaScript project; `react-router typegen` runs clean) | `evidence/code-review/typegen.log` |
| 15 | React rules: hooks, keys, effects, waterfalls | PASS | eslint-plugin-react-hooks clean (`lint.log`); intervals cleared (`hero.jsx:62`, `hero-usps.jsx:75`); loaders fetch from KV in one call per route |
| 16 | WordPress conventions | PASS | Nonce + capability checks on meta save (`post-types.php:119`), `sanitize_*`/`esc_url_raw` on all input, settings sanitised per field type, `php -l` clean (from earlier run) |
| 17 | N+1 / unbounded queries / heavy request path | PASS | CMS sync uses `mapLimit` concurrency; post index paginated (`POSTS_PER_PAGE = 12`); KV list paged with cursor |
| 18 | Bundle bloat, leaks | PASS (perf work in skill 05) | Largest chunk `model-*.js` 702 kB (three.js, lazy-loaded for the 3D model); listener add/remove balanced (12 vs 13) |
| 19 | Logging, health, shutdown, timeouts | FIXED | Lead payload no longer logged; `/healthz` added (test RED→GREEN); SIGTERM flushes KV; timeouts: CMS fetch, lead forward 10 s, Turnstile 5 s |
| 20 | CI, lockfile, runtime pin | FIXED | Added `.github/workflows/ci.yml` (lint, build, test) and `.nvmrc` (22); lockfile committed; `engines.node >=20.19` |
| 21 | README: setup, env vars, deploy | PASS | README run/deploy sections + `.dev.vars.example`; Hostinger settings and env vars documented |

## Changes made

| File | Change | Why |
|---|---|---|
| `app/lib/leads.server.js` | Queue leads when no CMS is configured; never log lead payloads; retry TTL 30 → 90 days | Leads were silently lost on the live site and PII was logged |
| `tests/unit/leads.test.js` | Test for the no-CMS path (queued, not logged, delivered after connect) | Regression for the High bug |
| `server/app.js`, `server.js` | `/healthz`; `missingSettings()` startup warning | Operability; misconfiguration now visible in Hostinger runtime logs |
| `tests/unit/node-server.test.js` | Tests for `/healthz` and `missingSettings` | Cover the new behaviour |
| `.nvmrc`, `.github/workflows/ci.yml` | Node 22 pin; CI running lint, build, unit tests on PRs and `master` | No CI existed |
| `package.json`, `package-lock.json` | Removed unused `@react-router/node` | knip |

## Backlog (not fixed in this run)

| Item | Severity | Reason not fixed | Owner | Next step |
|---|---|---|---|---|
| 15 unused files (`decoder-text`, `divider`, `input`, `link`, `list`, `segmented-control` components, `utils/clamp,delay,timecode`) and 42 unused exports | Low | Deleting files needs the user's approval | dev | Approve deletion; rerun knip |
| `app/routes/home/sections.jsx` 1,197 lines | Medium | Broad refactor, out of scope for a targeted fix | dev | Split into one file per section under `app/routes/home/sections/` |
| semgrep `npm-missing-minimum-release-age` on `.npmrc` | Low | `.npmrc` is hook-protected (may hold tokens), not read | dev/user | Add `min-release-age` (npm ≥11) or equivalent supply-chain delay if desired |
| Visitor IP behind Hostinger's proxy (`TRUST_PROXY=1`) unverified | Medium | Needs real requests on production; passive-only intake | dev | Verify after `CMS_URL`/`PA_SHARED_SECRET` are set (security-suite) |
| `/_headers` served publicly by LiteSpeed | Low | Static files are served before Node | dev | Drop `public/_headers` from the Hostinger build (security-suite) |

## Regression check

- Build: OK · Lint: OK · Typecheck (`react-router typegen`): OK · Tests: 137/137
- Evidence: `.weblaunch/evidence/code-review/` (build.log, lint.log, unit.log, typegen.log, knip.log, jscpd.log, madge.log, semgrep.json)
