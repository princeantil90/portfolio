# WCAG 2.2 A/AA conformance: princeantil.com

VPAT 2.5-style self-assessment, 2026-12-23. Scope: all 15 page templates on desktop (1440), iPad (810), phone (412) and 320 px, light and dark themes. This is a technical assessment, not legal advice; ADA risk also depends on content, PDFs and third-party widgets the owner controls.

Terms: **Supports**, **Partially supports**, **Does not support**, **N/A**.

## Level A

| SC | Name | Level | Status | Notes |
|---|---|---|---|---|
| 1.1.1 | Non-text content | A | Supports | Every `<img>` has `alt` (decorative = `""`); 3D model wrapper `role="img"` + label; icon buttons labelled (axe, pa11y) |
| 1.2.1 | Audio-only / video-only | A | N/A | No audio or video content |
| 1.2.2 | Captions (prerecorded) | A | N/A | No video |
| 1.2.3 | Audio description or alternative | A | N/A | No video |
| 1.3.1 | Info and relationships | A | Supports | One `main`, `header`, labelled `nav`s, `contentinfo` (now outside `main`, **fixed**); headings in order; lists and fieldsets for radio/checkbox groups |
| 1.3.2 | Meaningful sequence | A | Supports | DOM order matches visual order; moving ticker copy `aria-hidden` |
| 1.3.3 | Sensory characteristics | A | Supports | No shape/position-only instructions |
| 1.4.1 | Use of colour | A | Supports | Inline links underlined (**fixed** in 03); errors have icon + text |
| 1.4.2 | Audio control | A | N/A | No audio |
| 2.1.1 | Keyboard | A | Supports | All controls reachable and operable (scripted Tab walk on 14 templates; menu, quiz, form, theme toggle e2e) |
| 2.1.2 | No keyboard trap | A | Supports | Tab walk completes every page; mobile menu traps intentionally and releases on Esc (e2e) |
| 2.1.4 | Character key shortcuts | A | N/A | No single-key shortcuts |
| 2.2.1 | Timing adjustable | A | Supports | Only time-based rule: the form's 6-hour signed timer; expiry gives a clear "please try again" message |
| 2.2.2 | Pause, stop, hide | A | Supports | **Fixed:** one "Pause animations" button stops the highlights, latest-project cycle, ticker and live dot; the button was previously unclickable on desktop (covered by the heading). All motion off under `prefers-reduced-motion` |
| 2.3.1 | Three flashes | A | Supports | No flashing content |
| 2.4.1 | Bypass blocks | A | Supports | "Skip to main content" is the first Tab stop on every page |
| 2.4.2 | Page titled | A | Supports | Unique, descriptive titles on all templates |
| 2.4.3 | Focus order | A | Supports | Logical order (Tab walk) |
| 2.4.4 | Link purpose (in context) | A | Supports | Card links carry the item name ("Visit live store: NIKARCH"); e2e checks visible text is part of each spoken label |
| 2.5.1 | Pointer gestures | A | Supports | No multipoint or path gestures |
| 2.5.2 | Pointer cancellation | A | Supports | Native buttons and links (activate on up-event) |
| 2.5.3 | Label in name | A | Supports | e2e test "links with a spoken label include their visible text" |
| 2.5.4 | Motion actuation | A | N/A | No device-motion input |
| 3.1.1 | Language of page | A | Supports | `<html lang="en">` |
| 3.2.1 | On focus | A | Supports | No context change on focus |
| 3.2.2 | On input | A | Supports | No auto-submit; theme change is a deliberate button |
| 3.2.6 | Consistent help | A | Supports | Contact link in the header, the footer and the mobile CTA, in the same place on every page |
| 3.3.1 | Error identification | A | Supports | Text errors, `aria-invalid`, `role="alert"`; Store URL now linked via `aria-describedby` (**fixed**) |
| 3.3.2 | Labels or instructions | A | Supports | Visible labels on every field; optional fields marked in text |
| 3.3.7 | Redundant entry | A | Supports | Quiz results prefill the contact form; no re-entry within a process |
| 4.1.2 | Name, role, value | A | Supports | axe + pa11y 0 issues; pause button `aria-pressed`; menu button `aria-expanded` |

## Level AA

| SC | Name | Level | Status | Notes |
|---|---|---|---|---|
| 1.2.4 | Captions (live) | AA | N/A | No live media |
| 1.2.5 | Audio description | AA | N/A | No video |
| 1.3.4 | Orientation | AA | Supports | No orientation lock |
| 1.3.5 | Identify input purpose | AA | Supports | `autocomplete` name, email, organization, url; explicit input types (**fixed**, pa11y) |
| 1.4.3 | Contrast (minimum) | AA | Supports | axe in both themes on all templates: 0 issues. **Fixed:** hero card faded in at 3.5:1 while animating; the entrance is now slide-only. Lighthouse accessibility 100 on all 14 scorable templates × 2 devices |
| 1.4.4 | Resize text | AA | Supports | Rem-based type; no clipping at 200 % |
| 1.4.5 | Images of text | AA | Partially supports | Client storefront screenshots contain text (essential: they show the real store); the project write-up carries the information |
| 1.4.10 | Reflow | AA | Supports | 0 px horizontal overflow at 320 CSS px on all templates |
| 1.4.11 | Non-text contrast | AA | Supports | Focus rings 2 px accent/text colour; input borders checked by axe |
| 1.4.12 | Text spacing | AA | Supports | No overflow with WCAG spacing override. Insights card excerpts are line-clamped teasers and show less text; the full article is one link away |
| 1.4.13 | Content on hover or focus | AA | Supports | No hover-only popups or tooltips |
| 2.4.5 | Multiple ways | AA | Supports | Navigation, footer links, sitemap, insights topic filter |
| 2.4.6 | Headings and labels | AA | Supports | Descriptive headings; heading outline has no skipped levels |
| 2.4.7 | Focus visible | AA | Supports | Visible ring on every stop; stretched card links outline the card (`:has(:focus-visible)`); confirmed in forced-colours mode |
| 2.4.11 | Focus not obscured (minimum) | AA | Supports | Sticky header doesn't cover focused items. Cookie banner reserves its height while open, and fixed bars step aside; e2e checks every Tab stop on desktop, iPad and phone (fixed in analytics-setup) |
| 2.5.7 | Dragging movements | AA | N/A | No drag interactions |
| 2.5.8 | Target size (minimum) | AA | Supports | All targets ≥ 24 px or meet the spacing/inline exception (scripted check, desktop + phone) |
| 3.1.2 | Language of parts | AA | Supports | Content is English; proper names only |
| 3.2.3 | Consistent navigation | AA | Supports | Same header/footer on every page |
| 3.2.4 | Consistent identification | AA | Supports | Same labels for the same functions |
| 3.3.3 | Error suggestion | AA | Supports | Errors say how to fix ("like yourstore.com") |
| 3.3.4 | Error prevention (legal, financial, data) | AA | N/A | No legal/financial transactions; the enquiry can be resent |
| 3.3.8 | Accessible authentication (minimum) | AA | Supports | No logins. Turnstile is non-interactive for most visitors; the statement offers the contact page email as an alternative |
| 4.1.3 | Status messages | AA | Supports | Form success and quiz result use `role="status"` / `aria-live="polite"` |

## Documents and third parties

| Item | Status | Notes |
|---|---|---|
| `prince-antil-resume.pdf` | Supports (basic) | Tagged PDF: structure tree, `Marked`, `/Lang`, `/Title` present. Reading order not hand-verified in a screen reader (owner task) |
| Cal.com / Calendly booking frames | Not assessed | Vendor widgets; alternative contact route stated on `/accessibility` |
| Cloudflare Turnstile | Supports (vendor) | Accessible challenge per vendor docs; form alternative available |
| Cookie consent banner | Supports | axe clean; keyboard operable; focus never hidden behind it; in-text link underlined (analytics-setup) |
