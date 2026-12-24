# 13 · Final QA: report

- **Run:** 2026-12-23, branch `weblaunch-final-qa`. This is the final build of all 12 earlier steps, measured locally (HTTP/2 + Brotli proxy) plus passive checks of the live site.
- **Verdict: NO-GO until one condition is met, then GO-WITH-CONDITIONS.**
  - **Blocking:** on the live site, enquiries are stored but **nobody is notified**: neither WordPress nor SMTP is configured. That is a "forms not delivering" NO-GO.
  - To clear it: set `CMS_URL` + `PA_SHARED_SECRET`, or the SMTP settings (12), deploy the branches, then send one test enquiry and confirm it arrives.
  - Once that's done, everything else open is Medium or Low with an owner (backlog), which means GO-WITH-CONDITIONS.

## Re-verification (final build)

| Check | Result |
|---|---|
| Lighthouse, 11 URLs × mobile/desktop | Accessibility, Best Practices, SEO **100 on all 22**. Performance: desktop 100 on all 11; mobile 97–99 on 10 URLs, **home 93** (LCP 3.0 s; open, see 05) |
| axe (WCAG 2.2 AA), 22 URLs × 2 devices | **0 violations** after the fix below |
| Unit / e2e / analytics + pixels | 186/186 · 248 passed / 49 skipped (by design) · 28/28 |
| Console errors and failed requests, 22 URLs | 0 (07) |
| HTML validation | Only the validator's false positive on React image preloads remains (07) |

## Defects found in this pass

| # | Severity | Defect | Steps | Status |
|---|---|---|---|---|
| 1 | Serious (a11y) | Hero stat labels fade in from 0 opacity, failing contrast at 1.65:1 until the animation ends (desktop home) | Load `/` on desktop and run axe within 1 s | **FIXED**: slide-only `uspIn`; test `motion.test.js` guards every hero text animation; axe re-run 0 |
| 2 | — | Back/forward flagged by the QA script | Script timing; re-traced manually: full-page and in-app back/forward both restore the right page | Not a defect |

## Personas and edge cases (Playwright, local)

| Check | Result |
|---|---|
| First-time visitor, mobile: what is this, how to contact | PASS: name, role and platforms in the hero; "Let's talk" and the mobile CTA bar; contact in 1 click from every page |
| Keyboard / screen reader | PASS (06; axe 0; keyboard and focus e2e) |
| 200% zoom, 320 px and 2560 px wide | PASS: no horizontal scroll on 5 key pages |
| JavaScript disabled | PASS: h1, article text (560 words) and images are in the HTML (images now server-rendered, from 07) |
| Ad blocker (all tag hosts blocked) | PASS: navigation works, no page errors |
| "Seán O'Brien 🚀", `sean+qa@example.com`, double-click on send | PASS: accepted, exactly 1 request |
| Print the article | PASS |
| Skeptical buyer | **Condition:** no testimonials and no booking link (12 CRO); several case studies under 300 words (04) |
| Malicious user | PASS (09 + tests: rate limits, honeypot, signed timer, escaping, no header injection in lead emails) |
| Content editor | N/A tonight: WordPress isn't connected |

## 2026 standards check

| Area | Verdict |
|---|---|
| CWV incl. INP; RUM | PASS: TBT ≈ 0; web-vitals → GA4 after consent |
| Speculation Rules / View Transitions | Not used; React Router `prefetch="intent"` instead. Optional |
| WCAG 2.2 AA; European Accessibility Act | PASS technically. The EAA mostly applies to EU consumer services, so it's likely out of scope for a B2B portfolio (not legal advice) |
| Consent Mode v2; measurement without third-party cookies | PASS (10); server-side conversions in the backlog |
| AI search readiness | PASS: JSON-LD, `llms.txt`; AI crawler policy for you to confirm (04) |
| Security: CSP with nonces, pinned actions | PASS (02, 09) |
| Observability: error + uptime monitoring | **Condition** (07): not set up |

## Launch checklist

| Item | Status |
|---|---|
| SSL, HTTP→HTTPS | ✅ live |
| www → apex redirect, trailing-slash 301 | ⏳ in code, **deploy needed** |
| Production env vars (CMS or SMTP, Turnstile, GA4) | ❌ **you**: blocking (leads) |
| robots.txt allows crawl, no stray noindex | ✅ live |
| Sitemap submitted, Search Console / Bing verified | ❌ you (sign-in) |
| Analytics receiving data | ❌ after GA4_ID is set |
| Error monitoring + uptime alerts | ❌ you (accounts) |
| Backups confirmed in hPanel | ❌ you |
| Rollback plan | ✅ revert the PR → Hostinger redeploys |
| Monitor 72 h after launch | ⏳ |
