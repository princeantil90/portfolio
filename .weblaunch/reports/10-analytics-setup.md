# 10 · Analytics setup: report

- **Site:** princeantil.com (local production build)
- **Run:** 2026-12-23, branch `weblaunch-analytics-setup`
- **Status:** passed-with-backlog
- **Exit gate:** met for everything that doesn't need a Google sign-in.
  - Every tracking-plan event verified: fires once, only after consent, with the right parameters (21 e2e checks × 3 devices, 3 green runs).
  - Data-layer unit tests green; performance re-checked with tags configured.
- **BLOCKED (your sign-in):** creating the GA4, GTM and Search Console properties, and submitting the sitemap. This ran overnight without you, and creating accounts is an external write I only do with your approval. The checklist below takes about 20 minutes.

## Summary

Most of the tracking already existed: about 35 tracked CTAs and links, a lead event, single-page page views, UTM attribution and a consent banner. The audit found 6 problems and fixed them:

1. **Tracking couldn't be switched on without WordPress.** Analytics IDs came only from WordPress settings, and WordPress isn't connected, so the only option was editing code. You can now set `GA4_ID`, `GTM_ID`, `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` in hPanel → Node.js → Environment variables. WordPress values win when present. Malformed IDs are ignored, so a typo can't inject markup.
2. **Early events were lost.** Events fired after you accept but before the tag scripts load (they wait for the browser to go idle) went into the data layer in a format GA4 ignores. With GTM, every event used a format GTM can't trigger on. Consent now starts the tag queue at once, and each event goes out in the format its tool expects.
3. **No way to withdraw consent (GDPR Art. 7(3)).** The footer now has a "Cookie settings" button whenever tracking is configured. Declining after accepting reloads the page with every tag off.
4. **The banner hid keyboard focus (WCAG 2.4.11).**
   - On phones it covered the whole footer, the fixed action bar and "Back to top".
   - On desktop it covered the last case-study card, because the page couldn't scroll past it.

   While the banner is open, its height is now reserved at the bottom of the page, and the mobile action bar and "Back to top" step aside until a choice is made.
5. **Banner link relied on colour alone.** Its "Privacy policy" link sat inside a sentence with nothing but colour to mark it (axe `link-in-text-block`). It's now underlined.
6. **No field performance data.** Core Web Vitals (LCP, INP, CLS) are now reported as `web_vitals` events after consent, using Google's `web-vitals` 6 library (about 2 KB, loaded only after consent).

Also added: a `form_start` event on the contact form, the tracking plan, the measurement strategy, and CI wiring for the analytics tests.

## Verification

| Check | Result | Evidence |
|---|---|---|
| Nothing loads and no `_ga` cookie before a choice | PASS | `analytics.spec.js` test 1 |
| Decline keeps every tag off, across navigation | PASS | test 2 |
| Accept: `gtag.js` requested once; Consent Mode v2 defaults (`ad_*` denied) before `config`; `send_page_view: false`; exactly one `page_view` per route, including client-side navigation | PASS | test 3 + unit `analytics.test.js` |
| Withdraw via footer "Cookie settings" → reload → no tags | PASS | test 4 |
| `form_start` once with `form: contact` | PASS | test 5 |
| `web_vitals` sent for LCP and CLS with rating and value | PASS | test 6 |
| Banner: 0 axe violations; Accept is keyboard-focusable | FIXED | test 1 |
| Banner never hides a focused element (desktop, iPad, phone) | FIXED | test 7 (failed first on all 3 devices) |
| `generate_lead` on a real submission | PARTIAL | The submission itself is tested (`site.spec.js`), and the GA4/GTM event format is unit-tested. No test yet submits the form with GA4 active (that would need the rate-limited lead path on the analytics server). Confirm in GA4 Realtime (checklist step 6) |
| Hits reaching GA4 (DebugView or Realtime) | BLOCKED | Needs a real property; do step 6 of the checklist |
| Performance with GA4 configured | PASS | Mobile home with GA4 + banner: perf 93, a11y 100, BP 100, CLS 0, the same as without tags (`perf-with-tags.txt`) |

Runs: unit 159/159; main e2e 241 passed (17 skipped by design + 21 analytics tests that need the GA4 server); analytics spec 21/21 on 3 consecutive runs; lint and build OK.

## Account setup checklist (about 20 minutes, your sign-in)

1. **GA4.** analytics.google.com → Admin → Create property "princeantil.com", time zone India, currency USD (or INR).
   - Data stream → Web → `https://princeantil.com`.
   - Enhanced measurement on, but **"Form interactions" off** (the site sends its own events).
   - Copy the Measurement ID (`G-…`).
2. **GA4 settings.**
   - Data retention: 14 months.
   - Google Signals: off (the banner doesn't ask for ads consent).
   - Mark key events: `generate_lead` and `booking_click_after_lead`. They appear after the first hit; or create them under Admin → Events.
   - Register the custom dimensions and metrics listed in `tracking-plan.md`.
   - Define internal traffic by your IP and activate the filter.
3. **hPanel.** Websites → princeantil.com → Node.js → Environment variables: add `GA4_ID=G-…`, then redeploy or restart. GTM isn't needed; direct GA4 is lighter. Use GTM only if you want marketers to add tags without code, and then don't also set `GA4_ID`.
4. **Search Console.** search.google.com/search-console → Add property.
   - "Domain" needs a DNS TXT record, and I'll only change DNS with your approval.
   - "URL prefix" with the HTML tag method is simpler: copy the `content` value into `GOOGLE_SITE_VERIFICATION`, redeploy, then click Verify.
   - Then Sitemaps → submit `sitemap.xml`, and URL Inspection → Request indexing for `/`, `/services`, `/ai`, `/work`.
5. **Bing Webmaster Tools.** bing.com/webmasters → Import from Google Search Console (one click), or use the meta-tag method with `BING_SITE_VERIFICATION`.
6. **Verify.** Open the site, accept the banner, and check GA4 → Reports → Realtime shows you. Send a test enquiry and check `generate_lead` appears once.
7. **Links.** In GA4 Admin, link Search Console, and BigQuery export (free tier, recommended for raw data).
8. **Google Business Profile (optional).** See `seo-strategy.md` §6: service-area type, no address shown.
9. **Looker Studio.** Build the dashboard in `marketing-measurement.md` from the GA4 and Search Console connectors.

Or authorise me to do steps 1, 2, 4 and 7 through Google's APIs. Run `! gcloud auth application-default login --scopes=https://www.googleapis.com/auth/analytics.edit,https://www.googleapis.com/auth/webmasters,https://www.googleapis.com/auth/cloud-platform` yourself, and I'll show you the exact list of creations for one approval first.

## Changes made

| File | Change |
|---|---|
| `app/lib/cms.server.js` | `withEnvIds()`: GA4/GTM/verification IDs from env when WordPress has none, shape-validated |
| `app/components/analytics/analytics.jsx` | `startTracking()` on consent; `track()` per-tool format and no-op before consent; Web Vitals; reopen and withdraw; banner reserves its height |
| `app/lib/consent.js` | `hasTrackers()`, `CONSENT_OPEN_EVENT` |
| `app/components/footer/*` | "Cookie settings" button (only when tracking is configured) |
| `app/components/analytics/analytics.module.css` | Underlined in-text link |
| `app/global.css` | `scroll-padding-bottom` and `padding-bottom` from `--consentOffset` |
| `app/components/mobile-cta/*.css`, `scroll-top/*.css` | Hidden while the banner is open |
| `app/routes/contact/contact.jsx` | `form_start` once |
| `package.json` | `web-vitals` ^6.2.3 (0 audit findings) |
| `tests/unit/analytics.test.js`, `tests/unit/cms.test.js` | Consent and format tests, env ID tests (failed first) |
| `tests/e2e/analytics.spec.js` | 7 consent and tag tests (failed first) |
| `.github/workflows/ci.yml`, `TESTING.md` | Second server with a test GA4 ID; analytics run |

## Backlog

| Item | Severity | Owner | Next |
|---|---|---|---|
| Create GA4 / Search Console / Bing and set IDs | High | user | Checklist above |
| Google Ads remarketing needs an "advertising" consent choice | Low | dev | Only if you run Ads |
| Visitor country unknown on Hostinger → banner shown worldwide | Low | platform | Fine for compliance; revisit if moving to Cloudflare |
| Prettier not enforced (3 touched files were already unformatted) | Low | dev | Add `prettier --check` to CI in best-practices |
