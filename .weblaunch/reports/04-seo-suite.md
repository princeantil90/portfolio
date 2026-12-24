# 04 · SEO suite: report

- **Site:** princeantil.com (local production build; production checked passively)
- **Run:** 2026-12-23, branch `weblaunch-seo-suite`
- **Status:** passed-with-backlog
- **Exit gate:** met.
  - Lighthouse SEO: 100 on all 46 runs (23 URLs × mobile + desktop).
  - None of: broken internal links, non-canonical sitemap URLs, duplicate titles or descriptions, pages missing title/description/h1/canonical, structured-data errors, accidental noindex.
  - Strategy doc written.
  - Search Console and Bing submission: BLOCKED on sign-in, handed to analytics-setup.

## Summary

The SEO foundation was already strong: server-rendered pages, a canonical and social tags on every page, a sitemap and robots built from the content, JSON-LD on most templates, and `llms.txt`. The crawl found 5 problems, all fixed:

1. **Duplicate description.** `/privacy` and `/accessibility` reused the homepage description.
2. **Long titles.** Three case-study titles ran 66–77 characters and would be cut off in results.
3. **Missing structured data.** `/contact`, `/ai-readiness` and the content pages had no JSON-LD.
4. **Trailing-slash duplicates.** `/work/` served a duplicate page. It now gets a 301 to `/work`. Writing that rule turned up an **open-redirect** case (`/\evil.example/`), now blocked and covered by a test.
5. **Seed ignored SEO fields.** The local seed fallback ignored the per-item SEO title and description fields WordPress already has, so editors' SEO copy only worked with a live CMS.

Found along the way and fixed (not SEO, but a real defect):

6. **Dark flash for light-mode visitors.** On the default "system" theme, the page flashed dark for a moment after load. The theme provider wrote a placeholder `dark` to `<body>` before reading the device setting, and the 0.4 s background transition turned that into a visible grey flicker. It surfaced as an intermittent axe contrast failure on `/labs` under load. New e2e test: failed first (`["dark","light"]`), passes now.

## Scores

| Check | Before (live baseline) | After (local build) |
|---|---|---|
| Lighthouse SEO, mobile + desktop | 100 on all 22 baseline runs | 100 on all 46 runs (`evidence/seo-suite/lighthouse-seo.txt`)* |
| schema.org validator | not run | 0 errors, 0 warnings on 13 templates; `/privacy` throttled, same generator as `/accessibility` (`schema-validator.txt`) |
| Crawl issues | 2 + 3 + 4 templates (see Summary) | 0 (`crawl.csv`, `crawl-summary.txt`) |

\* The localhost build sends `Disallow: /` on purpose, so preview copies never get indexed. Lighthouse's `is-crawlable` and `robots-txt` audits were skipped locally; production passes both (baseline, and the robots.txt check below).

## Checklist

| # | Item | Verdict | Evidence / notes |
|---|---|---|---|
| 1 | HTTPS, one host, no chains | FIXED | HTTP→HTTPS 301 (1 hop). `www` → apex 301 shipped in security-suite and not yet deployed (prod still 200 on www). Trailing slash now 301s to the slash-free URL. `http://www` will take 2 hops (host's HTTPS redirect, then www→apex), which is acceptable. `prod-technical.txt` |
| 2 | Status codes, branded 404 | PASS | Real 404 with navigation and popular links; `/articles` → 301 `/insights` |
| 3 | robots.txt | PASS | Production allows all, disallows `/api/`, lists the sitemap; previews and localhost disallow everything; production not noindexed |
| 4 | XML sitemap | PASS | 22 production URLs (24 locally with the new statement), all 200, all canonical, `lastmod` from the CMS, regenerated per request from content |
| 5 | Canonicals | PASS | Absolute and self-referencing on all 23; tracking params and `/WORK`-style case variants point to the canonical |
| 6 | Server rendering | PASS | All main-content words present in raw HTML (apparent gaps were CSS uppercase labels); links are `<a href>` |
| 7 | International | N/A | Single locale; `lang="en"`, `og:locale` |
| 8 | Mobile-friendly | PASS | Viewport, 0 overflow at 320 px, tap targets checked in 06 |
| 9 | Core Web Vitals | DEFERRED | performance-suite (mobile home LCP 4.3 s on the live baseline) |
| 10 | Crawl budget | PASS | No faceted or calendar traps; insights pagination canonicalised; every page ≤ 2 clicks from home |
| 11 | Duplicates | FIXED | Duplicate description removed; trailing-slash duplicate 301s |
| 12 | Trust | PASS | No mixed content, valid TLS (09) |
| 13 | Titles | FIXED | All unique and ≤ 60 characters. The 3 long case-study titles have SEO titles in the seed and WordPress. `/privacy` is 29 characters, a clear navigational title kept as is |
| 14 | Descriptions | FIXED | All unique, 70–160 characters; `/privacy` and `/accessibility` have their own |
| 15 | One h1, hierarchy | PASS | 1 h1 per page; no skips (06) |
| 16 | Content depth | BACKLOG | Case studies are 160–280 words, below the 300 guide. Needs your real project facts, which I won't invent. `/contact` and `/ai-readiness` are transactional, so fine |
| 17 | One topic per URL | PASS | Keyword → URL map in `seo-strategy.md`; no cannibalising pairs |
| 18 | URLs | PASS | Short, lowercase, hyphenated |
| 19 | Internal links | PASS | 25 internal targets, all 200; breadcrumbs (visual + schema); no internal `nofollow` |
| 20 | Images | PASS | 0 missing `alt`; AVIF/WebP srcset, sizes set, lazy below the fold |
| 21 | Video | N/A | No video |
| 22 | OG and Twitter | PASS | Every 200 page has `og:title`, description, image, url, type and `summary_large_image` |
| 23 | Favicons, manifest | PASS | SVG + ICO + Apple icon + `manifest.webmanifest` |
| 24 | Sitewide schema | PASS | WebSite, Person, Organization (company), ProfessionalService; `sameAs` from social settings |
| 25 | Template schema | FIXED | New `simplePageSchema`: ContactPage, WebPage and BreadcrumbList for contact, quiz and content pages. Existing: BlogPosting, Blog, CreativeWork, FAQPage (visible FAQs), BreadcrumbList |
| 26 | Schema from real data, valid | PASS | All built from CMS data; validator 0 errors; e2e test checks breadcrumbs on 13 templates |
| 27 | LocalBusiness / NAP | N/A | Service-area professional with no public address; locality in the Person schema matches the footer |
| 28 | Location pages, GBP | N/A / guidance | GBP guidance in strategy §6 |
| 29 | Quotable answers, FAQ | PASS | FAQ on `/about`, short intros on every page, consistent entity naming |
| 30 | llms.txt, AI crawler policy | PASS, needs your confirmation | `llms.txt` 200. robots welcomes AI crawlers, an existing deliberate choice; confirm or ask me to block training bots (strategy §7) |
| 31 | Author pages | PASS | `/about`, `/certifications` with credential schema |
| 32 | Search Console / Bing | BLOCKED (sign-in) | Verification meta tags already supported via WordPress settings `google_verification` and `bing_verification`; property creation and sitemap submission happen in analytics-setup |
| 33 | IndexNow | BACKLOG | Not implemented; low value at this content volume |

## Changes made

| File | Change |
|---|---|
| `app/lib/seed-adapter.js` | `seoFrom(meta)`: projects, posts and pages use seed `seo_title` / `seo_description`, the same keys WordPress stores |
| `wordpress/pa-headless/seed/seed.json` | SEO titles for 3 case studies; SEO descriptions for privacy and accessibility (imported into WordPress by `wp pa seed`) |
| `app/lib/seo.js` | `simplePageSchema()`: WebPage (or subtype) + BreadcrumbList |
| `app/routes/contact/*`, `ai-readiness/route.jsx`, `page/route.jsx` | Emit JSON-LD |
| `server/app.js` | Trailing-slash 301 (GET/HEAD, query kept), ignoring `//` and `/\` paths |
| `tests/unit/content.test.js` | Every project/page title ≤ 60 characters; none reuses the homepage description (both failed first) |
| `tests/unit/node-server.test.js` | Trailing-slash redirect; open-redirect guard (both failed first; the guard test found the `/\` bug) |
| `tests/e2e/site.spec.js` | BreadcrumbList on 13 templates (failed first on `/contact`); light-mode visitor never gets `data-theme="dark"` (failed first) |
| `app/components/theme-provider/theme-provider.jsx` | Only mirror the theme onto `<body>` once the OS preference is known |

## Backlog

| Item | Severity | Owner | Next step |
|---|---|---|---|
| Case studies under 300 words | Medium | user | Add challenge numbers, results and a quote per project in WordPress |
| Verify Search Console + Bing, submit sitemap | High | user (sign-in) | analytics-setup |
| Confirm AI crawler policy | — | user | Keep "welcome all" or block training bots |
| 3 competitors for the gap analysis | Low | user | Name them |
| IndexNow ping on publish | Low | dev | Revalidate webhook → api.indexnow.org with a key file |
| Deploy www→apex + trailing-slash redirects | High | user | Merge and deploy the WebLaunch branches |

## Regression check

- Build OK · Lint OK · Unit 153/153 · E2E: 241 passed, 17 skipped, 3 consecutive green runs (`e2e-full.log`, `e2e-run2.log`, `e2e-run3.log`)
