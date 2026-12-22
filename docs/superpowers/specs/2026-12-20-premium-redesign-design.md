# Premium redesign: brand, layout and page structure

Date: 2026-12-20 · Branch: `feature/premium-portfolio`

## Why

The site should feel spacious, calm and high-end to eCommerce store owners. Today it feels busy: a rainbow
gradient, patterned section backgrounds with glowing "needle" divider lines, and a single long page that
tries to say everything. The owner rejected the logo twice and wants a creative, premium mark.

## Decisions made by the owner

| Topic | Choice |
|---|---|
| Colors | **Midnight & champagne**, in both themes |
| Logo | **Maison monogram**: refined serif "PA" in a fine hairline crest + "PRINCE ANTIL" in wide-spaced capitals |
| Structure | **Highlights homepage + 6 dedicated pages** |

Approaches considered for each are in the table above's alternatives (ink & emerald, monochrome + signal,
graphite & violet; geometric mark, signature, pure wordmark; 4-page and minimal-home structures).

## Goals

1. **Brand palette** (replaces the cyan→violet→pink gradient everywhere):
   - Dark: background deep navy-black (~`#0A0D14`), raised surface (~`#111521`), ivory text (~`#F3EEE4`),
     muted text (ivory ~62%), hairline borders (ivory ~8–12%), accent champagne gold (~`#C9A86A`,
     lighter `#E2C893` for text on dark).
   - Light: warm ivory paper (~`#F7F3EC`), white-ish surface (~`#FFFDF9`), ink text (~`#14161D`),
     accent deeper gold (~`#8E6F35`) so text contrast passes WCAG AA.
   - One accent only. Gold is used sparingly: the serif accent words, active states, key buttons, hairlines.
   - Every text/background pair checked for WCAG AA (4.5:1 body, 3:1 large text and UI).
2. **Logo**: maison monogram drawn as vector paths (no font dependency), crest + "PRINCE ANTIL" caps
   lockup; monogram-only version for small sizes. Favicon, app icons and the social image regenerated.
3. **Sections**: no dot/grid patterns, no glowing scan/divider lines, no fade-between-backgrounds.
   Sections alternate between two flat surfaces (background / raised surface) with generous vertical
   space (~160px desktop, ~96px mobile). Clean edges, nothing decorative between them.
4. **Less copy per section**: homepage is highlights only, each with a "see more" link:
   hero → client logos strip → 3 service teasers → 3 featured client stores → 1 testimonial → contact CTA.
5. **Dedicated pages** (each with its own SEO title, description, schema and breadcrumb):
   - `/services`: all services (moved from home).
   - `/ai`: AI solutions, AI readiness quiz link.
   - `/work`: case studies + client showcase (`/projects/:slug` case pages stay).
   - `/labs`: personal projects.
   - `/about`: story, experience, certifications, process, SharpMonks, FAQ.
   - `/insights`: the blog (existing `/articles` redirects here with 301s).
   - `/contact`: unchanged.
   - Navigation: Work · Services · AI · Labs · About · Insights, plus "Start a project".
   - All copy stays in WordPress; new page-level fields are added to the plugin and seed.
6. **Then, with the owner's go-ahead**: performance suite, advanced SEO, security + bot-protection tests,
   detailed accessibility, responsive suite, Core Web Vitals, aiming for 100 in all four Lighthouse
   categories on mobile and desktop.

## Non-goals

- No change to the backend architecture (headless WordPress → Cloudflare KV), lead form or its defenses.
- No new copywriting beyond trimming and moving existing text (owner reviews copy separately).

## Anti-goals (would be failure even if it works)

- Any return of rainbow gradients, glowing lines or busy patterns.
- Any drop in performance or accessibility versus today (mobile 99 / desktop 100).
- Gold used so widely it looks cheap.

## Calls made by the builder (owner can override)

- Keep Inter (body) and Instrument Serif (accent); the serif suits the maison style and is already loaded.
- Keep the 3D credential card carousel in the hero, restyled to the new palette.
- Section scroll reveals stay, but subtler (fade + small rise, no blur, no wipes).
- "Insights" replaces "Articles" as the public name; old URLs redirect.

## Known limits

- SEO 100 is measurable only on the real domain: localhost and `*.pages.dev` deliberately send
  `Disallow: /`.
- "#1 on Google" cannot be guaranteed by code; the site can be made technically excellent and well
  structured, and the rest depends on content, links and time.
