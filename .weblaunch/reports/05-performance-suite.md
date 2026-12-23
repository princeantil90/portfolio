# 05 · Performance: report

- **Run:** 2026-12-23, branch `weblaunch-performance-suite` (lean pass, at your request to save tokens)
- **Status:** passed-with-backlog
- **Method:** Lighthouse 12 mobile, median of 3. The local production build ran behind a local HTTP/2 + Brotli proxy that mimics Hostinger's LiteSpeed, because the bare Node server doesn't compress and gave misleading numbers. The baseline is from the live site (passive).

## Results (mobile; desktop was already 98–100 live)

| URL | Live baseline | Local before | Local after | LCP after | TBT | CLS |
|---|---|---|---|---|---|---|
| `/` | 82 (LCP 4347) | 93 (LCP 3036) | **93** | 3027 ms ❌ | 0 | 0 |
| `/services` | 94 | 97 | **97** | 2280 ms | 0 | 0 |
| `/insights/agentic-ai…` | 81 (TBT 428) | 99 | **98** | 2129 ms | 0 | 0 |
| `/work` | 94 | 97 | **97** | 2276 ms | 0 | 0 |

The live numbers are lower because the live site runs older code: none of the WebLaunch branches are deployed yet. Re-measure live after deploying.

## What was found

- **Home stays at 93 (LCP 3.0 s against the 2.5 s target): open.**
  - In real Chrome with 4× CPU throttling, LCP equals first paint (472 ms); the LCP element is the large "ANTIL" text behind the hero.
  - Lighthouse's simulated LCP sits a fixed 1.2 s after its first paint.
  - Things that **did not** move it, each measured: a 24% smaller portrait, `content-visibility` on sections (reverted), and shipping the route manifest instead of fetching it.
  - Remaining suspects: the home page's 913 DOM elements, about 1.5 s of simulated style, layout and paint before first paint, and 152 KB of React/framework JavaScript.
  - The next step is a trace-level investigation, stopped here to save tokens. Field data from the `web-vitals` RUM events (10) will show whether real visitors are affected.
- The article's live TBT of 428 ms doesn't reproduce on the current code (0 ms).

## Changes

| Change | Effect |
|---|---|
| Portrait AVIFs re-encoded as grayscale q50 (SSIM no worse) | 76 → 58 KB and 43 → 34 KB per visitor |
| 720 px client screenshots + `srcset`/`sizes` on the hero card | Desktop card 116 → 37 KB (e2e asserts `-720.webp`); also offered to the client cards |
| `routeDiscovery: initial` | One fewer request (`/__manifest`) during hydration |

## Checklist (short)

| # | Item | Verdict |
|---|---|---|
| 1 | LCP image priority, format, srcset | PASS (AVIF, `fetchpriority=high`, eager) |
| 3 | TTFB / compression / HTTP/2 | PASS live (LiteSpeed Brotli, h2) |
| 6–9 | CLS: dimensions, banner overlay, metric fallback font, transform-only animations | PASS (CLS 0 everywhere) |
| 10–13 | JS / third parties | PASS (TBT 0; trackers load on idle after consent) |
| 14 | Fonts self-hosted WOFF2, swap, 2 preloads | PASS. Dropping Inter's optical-size axis could save ~30 KB but changes heading design: **your call** |
| 16 | Images responsive | FIXED (above) |
| 19 | Immutable caching of hashed assets | PASS |
| 22 | Prefetch | PASS (`prefetch="intent"`) |
| Guard | RUM via web-vitals → GA4 | PASS (10). Lighthouse CI budget: BACKLOG |

Tests: unit 179/179, e2e 248 passed / 49 skipped; lint OK.

## Backlog

| Item | Severity | Owner |
|---|---|---|
| Home mobile lab LCP 3.0 s (target 2.5): trace-level investigation of pre-paint style/layout | Medium | dev |
| Lighthouse CI budget in CI (perf ≥ 0.95 on 4 key URLs) | Low | dev |
| Re-measure live after deploying the branches | Medium | user, then dev |
