# Premium Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebrand the portfolio to Midnight & champagne with a maison monogram, calm flat sections, and a short highlights homepage that links to six dedicated pages.

**Architecture:** Colors live only in theme tokens (`theme.js`); every component reads tokens, so the palette swap is one file plus removal of hard-coded colors. Section components gain a teaser mode (`limit` + `more` link) and are reused both on the homepage and on new full pages. New routes reuse `getSite()` and the existing SEO helpers; page copy comes from new WordPress settings with seed fallbacks.

**Tech Stack:** React Router 7 (SSR, Cloudflare Pages), React 19, CSS Modules + PostCSS custom media, Vitest, Playwright, WordPress plugin `pa-headless` (PHP).

**Spec:** `docs/superpowers/specs/2026-12-20-premium-redesign-design.md`

## Global Constraints

- Dark: background `#0A0D14`, raised surface `#111521`, text `#F3EEE4`, accent `#C9A86A`, accent text on dark `#E2C893`.
- Light: background `#F7F3EC`, raised surface `#FFFDF9`, text `#14161D`, accent `#8E6F35`.
- One accent only. No rainbow gradient, no cyan/violet/pink, no glowing lines, no dot/grid patterns, no fades between section backgrounds.
- Body text and links must meet WCAG AA 4.5:1; large text and UI parts 3:1. Both themes.
- Section vertical space ~160px desktop, ~96px mobile.
- All visible copy comes from WordPress (seed fallback); nothing new hard-coded except structural labels already hard-coded today.
- Fonts stay: Inter (body), Instrument Serif (accent).
- No regression: Lighthouse performance mobile ≥ 99, desktop 100; accessibility and best practices 100.
- Work stays on branch `feature/premium-portfolio`. Commit only when the owner asks; steps marked "Checkpoint" are where a commit would go.

## Review Focus

- WordPress database not yet reseeded (new fields empty): every new page must still render a real `<h1>` and description from seed defaults, never blank or a crash.
- Old Google links to `/articles` and `/articles/:slug?page=2`: must 301 to `/insights…` keeping the slug and query string.
- A WordPress page whose slug is `services`, `ai`, `work`, `labs`, `about` or `insights`: the new route wins; the CMS page must not shadow it.
- Light theme gold on ivory: the accent is used for text (serif accent words, links); it must pass 4.5:1, not just look fine.
- No-JavaScript visitors and crawlers: every new page must be complete in the server HTML (teasers, links, copy) without client code.

---

### Task 1: Midnight & champagne tokens

**Files:**
- Modify: `app/components/theme-provider/theme.js` (the `dark` and `light` objects)
- Modify (remove hard-coded brand colors): `app/routes/home/sections.module.css`, `app/routes/home/hero-cards.module.css`, `app/routes/home/intro.module.css`, `app/components/monogram/monogram.module.css`, `app/layouts/navbar/navbar.module.css`, `app/components/prose/prose.module.css`, `app/routes/project/project.module.css`, `app/components/scroll-top/scroll-top.jsx`, `app/components/scroll-top/scroll-top.module.css`
- Test: `tests/unit/brand.test.js`

**Interfaces:**
- Produces: theme tokens `background`, `backgroundLight` (= raised surface), `text`, `accent` (decorative gold), `accentText` (gold for text, `#E2C893` dark / `#8E6F35` light), `onAccent`, `border`, `borderStrong`. `gradient` is redefined as a subtle gold sheen: dark `linear-gradient(120deg, #E2C893, #C9A86A 55%, #B08D4F)`, light `linear-gradient(120deg, #9A7A3E, #8E6F35 55%, #7A5E2A)`. Keep the name `gradient` so the 14 existing `var(--gradient)` users switch automatically.

- [ ] **Step 1: Write the failing tests** in `tests/unit/brand.test.js`:
  - `contrast(themes.dark.text, themes.dark.background) >= 4.5`, same for `accentText` on `background` and on `backgroundLight`, in both themes; `contrast(onAccent, accent) >= 4.5`.
  - `no legacy brand colors in app/`: read every `.css/.js/.jsx` under `app/` (excluding `brand-icons.js`) and assert none contains `#4fd1ee`, `#7c6cff`, `#d16ee8`, `124 108 255`, `79 209 238`.
  - Helper `contrast(a, b)` parses 6-digit hex only (so tokens under test must be hex) using the WCAG relative-luminance formula.
- [ ] **Step 2: Run** `npx vitest run tests/unit/brand.test.js`. Expected: FAIL (tokens are oklch, legacy colors present).
- [ ] **Step 3: Set the tokens** to the Global Constraints values (hex), add `accentText`, redefine `gradient` and `glow` (`rgb(201 168 106 / 0.18)` dark, `rgb(142 111 53 / 0.12)` light); then replace each legacy literal in the listed files with a token (`var(--accent)`, `var(--glow)`, `var(--border)`).
- [ ] **Step 4: Run** `npx vitest run`. Expected: all PASS.
- [ ] **Step 5: Visual check** in the browser at 1440 and 390 wide, dark and light: no cyan/violet/pink anywhere. Checkpoint.

### Task 2: Maison monogram logo and brand assets

**Files:**
- Rewrite: `app/components/monogram/monogram.jsx`, `app/components/monogram/monogram.module.css`
- Modify: `app/layouts/navbar/navbar.jsx` (lockup markup), `app/layouts/navbar/navbar.module.css` (`.logo*` rules), `app/components/footer/footer.jsx`
- Regenerate: `public/favicon.svg`, `public/favicon.ico`, `public/apple-touch-icon.png`, `public/icon-192.png`, `public/icon-512.png`, `public/og.png`
- Test: `tests/e2e/site.spec.js` (new test)

**Interfaces:**
- Produces: `<Monogram />` (props: `className`, CSS var `--size` = crest diameter, default `36px`) rendering an inline SVG: a hairline circle crest (stroke `currentColor` at 1px visual weight), an inner hairline circle, and "PA" as vector paths from Instrument Serif **regular (not italic)**, filled with `var(--accentText)`. The glyph paths are a constant in `monogram.jsx`, generated once with opentype.js from `@fontsource/instrument-serif` in the scratchpad (not a project dependency).
- Navbar lockup: `<Monogram />` + `<span class="wordmark">PRINCE ANTIL</span>` (Inter 500, 13px, letter-spacing 0.32em, uppercase via CSS from `identity.name`) + optional `identity.tagline` beneath in 9.5px accent caps. Remove the previous hairline divider and sheen.

- [ ] **Step 1: Write the failing e2e test** `header logo is the maison lockup`: on `/`, the link named `/home/i` in the banner contains an `svg circle` and text matching `/prince antil/i`; its computed `text-transform` on the wordmark is `uppercase`.
- [ ] **Step 2: Run** `npx playwright test -g "maison lockup" --project=desktop`. Expected: FAIL (no circle).
- [ ] **Step 3: Build the monogram and lockup** as specified; hover: crest stroke turns `var(--accent)` over 400ms (no rotation, no spark).
- [ ] **Step 4: Regenerate brand assets** from the same SVG (Chrome headless screenshots): favicon = crest on `#0A0D14` rounded square; app icons full-bleed; `og.png` 1200×630 with crest lockup, "eCommerce, *reimagined with AI.*" (serif accent in gold), and the proof line.
- [ ] **Step 5: Run** the test again. Expected: PASS. Checkpoint.

### Task 3: Calm, flat sections

**Files:**
- Modify: `app/routes/home/sections.module.css` (delete the "Section tones" and scroll-driven "scan-line/draw-line/eyebrow-in/title-wipe" blocks; add tone rules), `app/routes/home/intro.module.css` (delete `.aurora`, `.grid`), `app/routes/home/intro.jsx` (remove those elements), `app/components/reveal/reveal.module.css` (subtler reveal), `app/components/section/section.module.css`
- Test: `tests/e2e/site.spec.js` (new test)

**Interfaces:**
- Produces: `Section` accepts `tone="base" | "raised"` → `data-tone` attribute; CSS: `[data-tone='raised']` gets full-bleed `var(--backgroundLight)` via `box-shadow: 0 0 0 100vmax var(--backgroundLight); clip-path: inset(0 -100vmax)`; padding-block `160px` desktop / `96px` mobile. Pages alternate tones in render order (first section after hero is `raised`).
- Reveal keyframe: opacity 0→1, translateY 16px→0, 600ms, no blur/rotate/scale.

- [ ] **Step 1: Write the failing e2e test** `sections are flat and alternate`: on `/`, for every `main section[id]` except `#intro`, `getComputedStyle(el, '::before').backgroundImage` and `('::after')` are `none`; consecutive sections' `data-tone` alternate.
- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Implement** the tone prop and CSS removals above.
- [ ] **Step 4: Run** it. Expected: PASS. Visual check both themes. Checkpoint.

### Task 4: Teaser mode for section components

**Files:**
- Modify: `app/routes/home/sections.jsx` (`Services`, `AiSolutions`, `Work`, `ClientShowcase`, `Labs`, `Testimonials`, `LatestPosts`)
- Test: `tests/unit/sections.test.jsx`

**Interfaces:**
- Produces: each listed component takes `{ site, limit?: number, more?: { href: string, label: string }, tone?: 'base'|'raised', headingLevel?: 1|2 }`. With `limit`, render only the first `limit` items (ClientShowcase: featured first, as today) and hide secondary blocks (ClientShowcase stats list, AiSolutions sample prompts, Services checklists). With `more`, render one `<Button secondary href={more.href}>{more.label}</Button>` after the grid. `headingLevel: 1` renders the section title as the page `<h1>` (used on dedicated pages).

- [ ] **Step 1: Write the failing tests** (render with `react-dom/server` `renderToString` inside a `createMemoryRouter`/`MemoryRouter` using `seedToSite(seed)`):
  - `Services limit=3 renders 3 cards and a link to /services` (count `<article` occurrences = 3; contains `href="/services"`).
  - `ClientShowcase limit=3 renders the 3 featured stores first and no stats list`.
  - `Testimonials limit=1 renders one quote`.
  - `headingLevel=1 renders an h1`.
- [ ] **Step 2: Run** `npx vitest run tests/unit/sections.test.jsx`. Expected: FAIL.
- [ ] **Step 3: Implement** the props.
- [ ] **Step 4: Run** `npx vitest run`. Expected: PASS. Checkpoint.

### Task 5: Page copy in WordPress

**Files:**
- Modify: `wordpress/pa-headless/includes/schema.php` (new group `pages`), `wordpress/pa-headless/includes/serializers.php`, `app/lib/seed-adapter.js`, `wordpress/pa-headless/seed/seed.json`
- Test: `tests/unit/content.test.js`

**Interfaces:**
- Produces: `site.pages = { services, ai, work, labs, about, insights }`, each `{ title: string, intro: string, seoTitle: string, seoDescription: string, moreLabel: string }`. Settings keys `page_<name>_title`, `page_<name>_intro`, `page_<name>_seo_title`, `page_<name>_seo_description`, `page_<name>_more`. Empty values fall back: `title` → existing section title (`services_title` etc.; `about_heading` for about; `blog_title` for insights), `intro` → existing section intro, `seoTitle` → `title`, `moreLabel` → `"Explore " + lowercase(name label)`.
- Seed: fill all 30 keys with concise copy (SEO descriptions 140–160 chars, unique per page).

- [ ] **Step 1: Write the failing tests**: `seedToSite(seed).pages` has all six keys with non-empty `title`, `seoDescription` length 120–170, all `seoTitle` unique; and with every `page_*` setting removed, each page still has a non-empty `title` (fallback).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** schema group, serializer (same fallback rules in PHP), adapter, seed copy. `php -l` both PHP files.
- [ ] **Step 4: Run** `npx vitest run`. Expected: PASS. Checkpoint.

### Task 6: Dedicated pages and redirects

**Files:**
- Modify: `app/routes.js` (add routes before `:slug`)
- Create: `app/routes/services/route.jsx`, `app/routes/ai/route.jsx`, `app/routes/work/route.jsx`, `app/routes/labs/route.jsx`, `app/routes/about/route.jsx`, `app/routes/insights-redirect.js`
- Move: `routes/articles` → served at `insights`, `routes/article` → `insights/:slug`
- Modify: `app/components/post-card/post-card.jsx`, `app/layouts/error/error.jsx`, `app/routes/rss[.]xml.js`, `app/routes/llms[.]txt.js`, `app/routes/sitemap[.]xml.js`
- Test: `tests/e2e/site.spec.js` (update the `/articles` URLs; new tests)

**Interfaces:**
- Consumes: Task 4 component props, Task 5 `site.pages`.
- Each page route: `loader` returns `{ site, jsonLd }` with `graph(breadcrumbSchema(site, [{name:'Home',path:'/'},{name: page.title, path}]), …page-specific schema)`; `meta` = `buildMeta({ site, title: page.seoTitle, description: page.seoDescription, path })`.
- Page composition (all sections full, alternating tones, first section `headingLevel={1}`):
  - `/services`: `Services` → `Process` → `FinalCta`. Schema: `serviceSchema`.
  - `/ai`: `AiSolutions` → link card to `/ai-readiness` → `FinalCta`.
  - `/work`: `Work` → `ClientShowcase` → `FinalCta`.
  - `/labs`: `Labs` → `FinalCta`.
  - `/about`: `About` → `Company` → `Testimonials` → `Faq` → `FinalCta`. Schema: `personSchema`, `companySchema`, `faqSchema`.
  - `/insights`, `/insights/:slug`: the current articles routes, paths changed.
- `insights-redirect.js`: routes `articles` and `articles/:slug` → `redirect('/insights' + rest + search, 301)`.

- [ ] **Step 1: Write the failing e2e tests**:
  - `dedicated pages render`: for each of `/services, /ai, /work, /labs, /about, /insights` → status 200, exactly one `h1`, `<title>` unique across the six, `link[rel=canonical]` ends with the path, JSON-LD contains `BreadcrumbList`.
  - `old article URLs redirect`: `request.get('/articles/agentic-ai-ecommerce-where-it-pays-off?ref=x', {maxRedirects:0})` → 301 with `location` ending `/insights/agentic-ai-ecommerce-where-it-pays-off?ref=x`.
  - `pages work without JavaScript`: new context `javaScriptEnabled: false`, `/services` shows ≥ 6 service cards.
  - `CMS page cannot shadow a dedicated page`: `/about` renders the About section (`#about`), not the generic page template.
  - Update existing tests' `/articles` URLs to `/insights`.
- [ ] **Step 2: Run** `npx playwright test --project=desktop`. Expected: new tests FAIL.
- [ ] **Step 3: Implement** routes, redirects and link updates; sitemap lists the six pages at priority `0.9`.
- [ ] **Step 4: Run** the suite. Expected: PASS. Checkpoint.

### Task 7: Highlights homepage and navigation

**Files:**
- Modify: `app/routes/home/home.jsx`, `app/routes/home/route.js` (schema: keep website/person/company; drop faq/service), `wordpress/pa-headless/seed/seed.json` (`nav`), `app/layouts/navbar/navbar.jsx` (scroll-spy only for `/#…` links; route links use `aria-current`), `app/components/footer/footer.jsx` (page links)
- Test: `tests/e2e/site.spec.js` (replace the scroll-spy test)

**Interfaces:**
- Consumes: Task 4 props, Task 5 `site.pages[*].moreLabel`.
- Home order: `Intro` → `TrustStrip` → `Services limit={3} more={{href:'/services'}}` → `ClientShowcase limit={3} more={{href:'/work'}}` → `AiSolutions limit={2} more={{href:'/ai'}}` → `Testimonials limit={1} more={{href:'/about'}}` → `FinalCta`.
- Seed nav: `Work | /work`, `Services | /services`, `AI | /ai`, `Labs | /labs`, `About | /about`, `Insights | /insights`, `Contact | /contact`.

- [ ] **Step 1: Write the failing tests**:
  - `homepage is highlights only`: `/` has ≤ 7 `main > section` elements and links to `/services`, `/work`, `/ai`, `/about`; total visible text length of `main` < 60% of the current value (record today's length in the test comment, measured before the change).
  - `menu marks the current page`: on `/services`, the nav link "Services" has `aria-current="page"`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the full e2e suite. Expected: PASS. Checkpoint.

### Task 8: Hero and details in the new palette

**Files:**
- Modify: `app/routes/home/hero-cards.module.css` (front card border `var(--accent)` hairline, no colored glow, halo removed), `app/routes/home/intro.module.css`, `app/components/scroll-top/scroll-top.module.css` (ring stroke `var(--accent)`), `app/components/button/button.module.css` (primary: `var(--accent)` fill, `var(--onAccent)` text; no gradient)
- Test: covered by Task 1 contrast tests and visual check.

- [ ] **Step 1: Implement** the listed restyles.
- [ ] **Step 2: Visual check** at 1440, 1024, 768, 390 wide, both themes; screenshots into `.playwright-mcp/`. Expected: gold used only on accent words, primary button, active nav, card hairline, scroll ring.
- [ ] **Step 3: Run** `npx vitest run` and `npx eslint .`. Expected: PASS / clean. Checkpoint.

### Task 9: Verify and hand over

- [ ] **Step 1:** `npx eslint .` → clean; `npx vitest run` → all pass.
- [ ] **Step 2:** `npx react-router build`, run `npx wrangler pages dev ./build/client --port 8788`, then `E2E_BASE_URL=http://localhost:8788 npx playwright test` → all pass.
- [ ] **Step 3:** Lighthouse mobile and desktop on `/`, `/services`, `/work`, `/about`, `/insights` → performance ≥ 99 mobile / 100 desktop, accessibility 100, best practices 100 (SEO 100 except the intentional localhost `robots.txt` block).
- [ ] **Step 4:** Stop the preview server. Report results, then **ask the owner** before running the performance, advanced SEO, security + bot-protection, detailed accessibility, responsive and Core Web Vitals suites (spec goal 6).
