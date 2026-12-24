# WebLaunch summary: princeantil.com

- **Date:** 2026-12-23
- **Branches:** one per step, each built on the previous; the last is `weblaunch-final-qa` and contains everything.
- **Not done:** nothing was pushed, deployed, published or changed on any account. Load tests ran on the local build only; the live site was checked passively.

**Verdict: NO-GO until enquiries are delivered** (set the CMS or SMTP settings in hPanel and deploy). After that: **GO-WITH-CONDITIONS**.

## Status of the 13 steps

| # | Step | Status | Commit |
|---|---|---|---|
| 01 | Code review | passed-with-backlog | 6624415 |
| 02 | Vulnerability fixes | passed-with-backlog | cca6c54 |
| 03 | Test suite | passed-with-backlog | cd53788 |
| 09 | Security | passed-with-backlog | c1c7005 |
| 06 | Accessibility | passed-with-backlog | 4091e98 |
| 04 | SEO | passed-with-backlog | 3f93eda |
| 10 | Analytics | passed-with-backlog (accounts blocked on sign-in) | ca47399 |
| 11 | Social | passed-with-backlog (accounts blocked on sign-in) | e63149d |
| 12 | Marketing & email | passed-with-backlog (provider + DNS are yours) | 540c799 |
| 05 | Performance | passed-with-backlog (mobile home 93) | 559ae06 |
| 07 | Best practices | passed-with-backlog | 44755a3 |
| 08 | Load test | passed-with-backlog (local only) | c0762f5 |
| 13 | Final QA | verdict above | (this commit) |

## Before and after: Lighthouse Performance, mobile

- **Before:** the live site at the start of the run.
- **After:** the final build, measured locally behind HTTP/2 + Brotli like Hostinger.
- **Everything else:** accessibility, best practices and SEO were 100 before and are 100 after on all 22 URL × device runs, and desktop performance is 100 on all 11 URLs.
- **These aren't strictly like-for-like** (different network and machine), so re-measure live after deploying.

| URL | Before (LCP) | After (LCP) |
|---|---|---|
| `/` | 82 (4.3 s) | **93** (3.0 s) |
| `/services` | 94 (2.6 s) | **97** (2.3 s) |
| `/about` | 95 (2.6 s) | **97** (2.3 s) |
| `/contact` | 97 (2.3 s) | **99** (2.1 s) |
| `/ai-readiness` | 97 (2.3 s) | **99** (2.1 s) |
| `/certifications` | 94 (2.7 s) | **98** (2.3 s) |
| `/insights` | 96 (2.4 s) | **99** (2.1 s) |
| `/insights/agentic-ai-ecommerce-where-it-pays-off` | 81 (2.5 s) | **98** (2.1 s) |
| `/projects/nikarch-architecture-studio` | 94 (2.4 s) | **99** (2.1 s) |
| `/work` | 94 (2.6 s) | **97** (2.3 s) |
| `/privacy` | 97 (2.4 s) | **99** (2.0 s) |

Other numbers:
- axe: 0 violations on 22 URLs × 2 devices
- tests: unit 186, e2e 248, analytics/pixels 28, plus k6 load scripts
- local capacity: about 300 req/s, roughly 7× the planned peak

**Not achieved:** mobile home performance is **93**, below the 95 target (lab LCP 3.0 s). Real Chrome paints it in under 0.5 s with 4× CPU throttling; the cause in Lighthouse's model is still open (05).

## What changed for visitors (highlights)

- Leads are never lost. The site can now email enquiries itself until WordPress is live, with no double emails afterwards (01, 12).
- Accessibility: a pause control for motion, a proper footer landmark, form errors linked to their fields, no fading text that fails contrast, and an accessibility statement (06, 13).
- SEO: unique titles and descriptions, JSON-LD on every template, www and trailing-slash redirects, no dark flash for light-mode visitors (04, 09).
- Analytics and pixels: nothing loads before consent, Cookie settings in the footer, the banner names ad pixels when they're configured, and one deduplicated lead event across GA4, Meta and LinkedIn (10, 11).
- Speed and markup: smaller portrait and screenshots, images in the server HTML with native lazy loading, valid markup (05, 07).
- Safety net: CI with lint, unit, e2e, analytics, audit and semgrep, pinned actions, Dependabot, security.txt (02, 03, 09).

## Backlog (36 items) by owner

- **You (accounts, DNS, content): 17.** Everything in the checklist below, plus content items (testimonials, booking link, case studies over 300 words, three competitors).
- **Dev: 12.** Mobile home LCP, Lighthouse CI budget, Prettier in CI, runbook/CHANGELOG, Meta Conversions API, soak test, and others.
- **Shared (you, then dev): 6. Platform: 1.**
- Full list: `.weblaunch/backlog.md`.

## Your checklist, in order

1. **Review and merge.** Open one PR from `weblaunch-final-qa` to `master`. It contains all 13 steps, and Hostinger deploys on merge. I haven't pushed anything.
2. **hPanel → Environment variables**, so enquiries reach you (blocking):
   - either `CMS_URL` + `PA_SHARED_SECRET` (WordPress)
   - or `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `LEAD_NOTIFY_EMAIL` (for example a `hello@princeantil.com` mailbox in hPanel → Emails)
   - plus `TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY`
   - Then send a test enquiry.
3. **Google:** create GA4 and set `GA4_ID`; verify Search Console with `GOOGLE_SITE_VERIFICATION`, and Bing; submit `https://princeantil.com/sitemap.xml` (10, steps 1–9).
4. **DNS (your approval):** DMARC `v=DMARC1; p=reject; adkim=s; aspf=s` now, and MX/SPF/DKIM when you pick an email provider (12). The TLS 1.3-only and CAA/DNSSEC decisions are in 09.
5. **Monitoring:** uptime checks (UptimeRobot) and error tracking (Sentry); confirm backups in hPanel (07).
6. **Content and decisions:**
   - confirm the "5 working days" accessibility reply promise and the AI-crawler policy
   - name 3 competitors
   - add 3 real testimonials and a booking link
   - expand the case studies past 300 words
   - apply the LinkedIn profile copy (`social-plan.md`)
   - choose a newsletter provider (`marketing-plan.md`)
7. **After deploy:**
   - `curl -s -o /dev/null -w '%{http_code}' https://princeantil.com/.env` should be 404
   - re-run Lighthouse on the live site
   - check share previews in the LinkedIn Post Inspector
