# 07 · Best practices: report

- **Run:** 2026-12-23, branch `weblaunch-best-practices` (lean pass)
- **Status:** passed-with-backlog
- **Specialist rows** (security, consent, a11y, SEO, performance) are taken from reports 02, 04, 05, 06, 09 and 10, re-checked only for regressions.

## Results

| # | Item | Verdict | Evidence |
|---|---|---|---|
| 1 | Console errors/warnings, failed requests | PASS | Playwright on all 22 URLs: 0 console errors or warnings, 0 responses ≥ 400 (`evidence/best-practices/console.log`) |
| 2 | HTTPS, mixed content, deprecated APIs | PASS | (04, 09); no `unload`/`document.write` |
| 3 | Image aspect ratio and resolution | PASS | width/height on all images; srcset 720–2880 |
| 4 | Doctype, charset first, `lang`, viewport | PASS | Checked on all 22 URLs; no `user-scalable=no` |
| 5 | Permission prompts on load | PASS | None |
| 6 | Paste allowed; vulnerable front-end libs | PASS | (02: 0 audit findings) |
| 7 | Source maps | PASS | None shipped publicly (decision: keep it that way) |
| 8 | HTML valid | **FIXED** | html-validate on 4 templates: 19 → 5 errors. The 5 left are a validator false positive: React's `<link rel=preload imagesrcset>` without `href` is allowed by the HTML spec |
| 8a | Images had no `src` in the server HTML (loaded only after JavaScript) | **FIXED** | `Image` now always renders `src`/`srcset` with native `loading="lazy"`; the 2 client cards wrongly marked `eager` made lazy (unit test + perf re-check: home 93, /work 97, unchanged) |
| 8b | `<div>` inside the menu button's `<span>` | **FIXED** | `nav-toggle.jsx` uses a `<span>`; unit test |
| 9 | CSS tokens, dark mode, print | PASS / N/A | Design tokens + themes; print not needed for a portfolio |
| 10 | Formatter + linter in CI, editorconfig | PARTIAL | ESLint in CI ✔; `.editorconfig` **added**. Prettier isn't enforced in CI: 3 files are unformatted at HEAD, so turning it on means one formatting-only commit (backlog) |
| 11–12 | Manifest, theme-color, favicons | PASS | `manifest.webmanifest`, `favicon.svg`/`.ico`, `apple-touch-icon.png` all 200 |
| 13 | PWA / offline | N/A | Not requested |
| 14 | Consent | PASS | (10, 11): nothing loads before consent; decline as easy as accept; Cookie settings in footer |
| 15 | Legal pages | PASS (legal review flagged) | Privacy + accessibility pages, dated, linked from the footer. You are not giving legal advice: have the privacy text reviewed once pixels or the newsletter go live |
| 16 | security.txt | PASS | 200 (09) |
| 17 | Data minimisation | PASS | Only name, email, message and consent are required; no PII in URLs or logs (12) |
| 18 | Branded 404/500, no stack traces | PASS | (03, 09) |
| 19 | Error monitoring (Sentry etc.) | BACKLOG | None; needs an account (your choice; Sentry free tier) |
| 20 | Uptime monitoring | BACKLOG | Suggest UptimeRobot / Better Stack on `/`, `/contact` and `/healthz` (your sign-in) |
| 21 | Backups | BACKLOG (user) | Hostinger daily backups; confirm in hPanel. The KV file (queued leads) is in `~/.pa-portfolio/` |
| 22 | Environments | PARTIAL | No staging; env documented in README; startup warnings for missing settings |
| 23 | Deploys and rollback | PASS | GitHub `master` → Hostinger auto-deploy; roll back by reverting the PR |
| 24 | Logging | PASS | Tagged logs, no PII (12) |
| 25–27 | Page purpose/CTA, form UX, responsive | PASS | (03, 06): 3 device projects in e2e |
| 28 | Dates/locale | PASS | Formatted dates |
| 29 | External links | PASS | All `target=_blank` have `noopener` (22 URLs) |
| 30 | Placeholders, TODO, lorem | PASS | grep: none in `app/` or the seed |
| 31 | README, TESTING, runbook, CHANGELOG | PARTIAL | README + TESTING ✔; runbook/CHANGELOG backlog |
| 32 | Dependency hygiene | PASS | Lockfile, `.nvmrc`, Dependabot |
| 33 | Page weight | PASS | Home first load about 520 KB |

Tests: unit 182/182, e2e 248 passed / 49 skipped; lint and build OK. Lighthouse Best Practices was 100 on every URL in the baseline and in 10; none of the changes here touch its audits.

## Backlog

| Item | Severity | Owner |
|---|---|---|
| Error monitoring (Sentry free tier) and uptime monitoring | Medium | user (accounts), then dev |
| Enforce Prettier in CI (one formatting-only commit first) | Low | dev |
| Short runbook (deploy, rollback, where leads queue) + CHANGELOG | Low | dev |
