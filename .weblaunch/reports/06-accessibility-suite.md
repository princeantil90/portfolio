# 06 · Accessibility suite — report

- **Site:** princeantil.com (local production build; live site for the baseline)
- **Run:** 2026-12-23 · branch `weblaunch-accessibility-suite`
- **Status:** passed-with-backlog
- **Exit gate:** met.
  - axe reports 0 violations of any impact on 15 templates, in both themes and on 3 devices; pa11y passes 15/15.
  - Lighthouse accessibility scores 100 on every page it can score (the 404 page can't be scored; axe and pa11y cover it).
  - Every WCAG 2.2 A/AA criterion is Supports or N/A, except 1.4.5, which is Partially (store screenshots necessarily contain text).
  - Lint and Playwright a11y tests run in CI, and the statement page is in place.
  - The cookie-banner check waits for skill 10.

  *Legal note:* this is a technical conformance assessment, not legal advice.

## Summary

The site started well: Lighthouse scored 100 on every page and the structure was solid. The automated scans plus manual testing found 6 real problems, all fixed:

1. **Pause button couldn't be clicked on desktop.** The homepage's only pause control was covered by the giant first name, so mouse and touch users couldn't use it.
2. **Some homepage motion couldn't be paused (WCAG 2.2.2).** The ticker, the latest-project cycle and the live dot had no pause control. One "Pause animations" button now stops all of them.
3. **Footer was inside `<main>`.** Screen-reader users had no page-footer landmark on any page. It now renders once, outside `main`.
4. **Store URL error wasn't announced.** The field's error message wasn't linked to the input.
5. **Contact inputs had no declared type.** pa11y rejected their `autocomplete` values as a result.
6. **Text faded in below the contrast minimum.** The hero cards were half-transparent while animating, at 3.5:1; the live baseline's contrast flag had the same cause. Cards now slide in without fading.

Added an accessibility statement at `/accessibility`, linked from every footer.

## Scores

| Check | Before | After |
|---|---|---|
| Lighthouse Accessibility (11 live URLs × 2 devices, baseline) | 100 on all 22 | 100 on all 28 scorable (14 templates × 2), homepage 3 runs each |
| axe (live baseline, WCAG A/AA) | 1 serious (contrast, mid-animation) | 0 violations of any impact, best-practice rules included, 15 templates × light/dark × 3 devices = 90 scans |
| pa11y / HTML_CodeSniffer (WCAG2AA) | 3 errors (contact) | 0 errors, 15/15 URLs |

## Manual checks

| # | Check | Verdict | Evidence |
|---|---|---|---|
| 1 | Keyboard operable, no traps | PASS | Scripted Tab walk on 14 templates (25–47 stops each, all complete): `evidence/accessibility-suite/manual.json`; menu, quiz, form, theme e2e |
| 2 | Visible focus ≥ 3:1, not obscured | PASS | Every stop has a ring; stretched card links outline the whole card; screenshots in light and forced colours. Cookie banner focus check deferred to skill 10 (banner not rendered yet) |
| 3 | Logical order; skip link first | PASS | First Tab = "Skip to main content" on all 14 templates |
| 4 | Modals | PASS | Only modal-like UI is the mobile menu: focus trapped, Esc closes (e2e) |
| 5 | Widgets follow APG patterns | PASS | Menu button `aria-expanded`; toggle buttons `aria-pressed`; quiz uses native radios in fieldsets |
| 6 | Landmarks, titles, `lang` | FIXED | Footer moved outside `<main>`; new test asserts 1 `contentinfo` and no footer in `main` on every page |
| 7 | Heading outline | PASS | One `h1`, no skipped levels on all templates |
| 8 | Alt text, icon button names | PASS | 0 `<img>` without `alt`; axe/pa11y clean |
| 9 | Link and button purpose | PASS | Card links name the item; label-in-name e2e test |
| 10 | Dynamic updates announced | PASS | Form success and quiz result `role="status"`; errors `role="alert"` |
| 11 | ARIA correctness | PASS | axe + pa11y 0; honeypot `aria-hidden` and `tabIndex=-1`; moving ticker copy `aria-hidden` |
| 12 | Labels, required in text | PASS | Visible labels; "optional" shown in text |
| 13 | Errors linked, focus to first | FIXED | Store URL `aria-describedby` added; new e2e "each error is announced with its field" (failed first, then passed) |
| 14 | `autocomplete`, redundant entry, accessible auth | FIXED | Explicit input types (pa11y 3 → 0); quiz prefills the form; no logins |
| 15 | Fieldsets; CAPTCHA alternative | PASS | Radio/checkbox groups in `fieldset`/`legend`; Turnstile plus contact alternative on `/accessibility` |
| 16 | Contrast incl. states | FIXED | Slide-only entrance; axe 0 in both themes; Lighthouse 100 |
| 17 | 200 % text / 320 px reflow | PASS | 0 px overflow at 320 px on every template |
| 18 | Text spacing; hover content | PASS | No overflow under WCAG override; teaser excerpts truncate by design (full text one click away); no hover popups |
| 19 | Not colour alone | PASS | Inline links underlined (fixed in 03) |
| 20 | Target size; dragging | PASS | WCAG 2.5.8 check with spacing and inline exceptions: 0 failures, desktop + phone (`target-size.txt`) |
| 21 | Captions / transcripts | N/A | No audio or video |
| 22 | Reduced motion; flashing; pause | FIXED | One pause control for all banner motion (e2e with motion on, every device); all motion off under `prefers-reduced-motion` |
| 23 | Time limits | PASS | Only the 6-hour form timer, with a clear retry message |
| 24 | Consistent nav, help | PASS | Same header, footer and contact routes everywhere |
| 25 | Tables, lists | PASS | No data tables; lists marked up as lists |
| 26 | PDFs | PASS (basic) | Résumé PDF is tagged (structure tree, language, title); screen-reader reading order is an owner check |
| 27 | Third-party widgets | PARTIAL | Turnstile (vendor-accessible); Cal.com/Calendly not assessed; cookie banner pending skill 10; alternatives stated on `/accessibility` |
| 28 | Orientation; forced colours | PASS | No lock; focus and content visible with `forced-colors: active` |

## Changes made

| File | Change | Why |
|---|---|---|
| `app/routes/home/hero-usps.jsx` | New `MotionToggle`; `HeroReel` uses banner-level paused state | One control for all banner motion (2.2.2) |
| `app/routes/home/hero.jsx` | Banner owns `paused`; `data-paused` on the section; latest-project cycle stops when paused; toggle shown even with no reel | 2.2.2 |
| `app/routes/home/hero.module.css` | Ticker and live dot pause when the banner is paused; `float` entrance is slide-only | 2.2.2; contrast during animation (1.4.3) |
| `app/routes/home/hero-usps.module.css` | Reel row and pause button stacked above the giant name | Button was unclickable on desktop |
| `app/root.jsx` + 9 routes/layouts | Footer rendered once after `</main>`; root error page gets `main` + footer | `contentinfo` landmark (1.3.1) |
| `app/routes/contact/contact.jsx` | `type="text"` on name/company/website; Store URL `aria-describedby` | 1.3.5, 3.3.1 |
| `app/components/footer/footer.*` | "Accessibility" link next to "Privacy" | Statement must be findable |
| `wordpress/pa-headless/seed/seed.json` | New page `accessibility` (editable in WordPress) | Accessibility statement |
| `tests/e2e/a11y.spec.js` | Light + dark, all axe rules incl. best practice, landmark check, `/accessibility` | Regression gate |
| `tests/e2e/site.spec.js` | Tests: errors announced per field; one control pauses all banner motion; statement linked from footer | Each failed first, then passed |
| `tests/unit/premium-color.test.jsx` | Label assertion "Pause highlights" → "Pause animations" | The button's scope widened on purpose; behaviour checked is unchanged |

## Backlog

| Item | Severity | Reason | Owner | Next step |
|---|---|---|---|---|
| Statement promises "a reply within 5 working days" | — | Commitment on your behalf | user | Confirm or edit in WordPress (Pages → Accessibility statement) |
| Cookie banner: focus-not-obscured and keyboard check | Medium | Banner only renders once tracking IDs exist | dev | Rerun in analytics-setup (skill 10) |
| Cal.com / Calendly widget accessibility | Low | Vendor iframes | vendor/user | Test when booking is enabled; keep the contact form as alternative |
| Résumé PDF reading order in a screen reader | Low | Needs VoiceOver/NVDA by hand | user | Open in Acrobat, Reading Order tool, or VoiceOver |
| Insights excerpts line-clamped | Low | Design choice; full text one click away | dev | Optional: drop the clamp on narrow screens |

## Regression check

- Build: OK · Lint (incl. `jsx-a11y`): OK · Unit: 149/149 · E2E: 235 passed, 17 skipped · pa11y: 15/15 · Lighthouse a11y: 100 on all scorable
