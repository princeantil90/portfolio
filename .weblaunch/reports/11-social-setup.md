# 11 · Social setup: report

- **Site:** princeantil.com (local production build)
- **Run:** 2026-12-23, branch `weblaunch-social-setup`
- **Status:** passed-with-backlog
- **Exit gate:** met for the website side.
  - OG and Twitter tags valid on every URL (SEO crawl, 04).
  - Profile links carry `rel="me"` and are in `sameAs`.
  - Share and embeds are lightweight.
  - Pixels fire only after consent, with the correct events, deduplicated (Playwright).
  - Plan written; nothing posted.
- **BLOCKED (your sign-in):** the profile audit on LinkedIn itself and pixel creation in Campaign Manager or Meta Events Manager. This ran overnight without you, and those are your accounts.

## Summary

The site side was mostly in place: OG and Twitter tags, a 1200×630 default image, a LinkedIn link in the footer and schema, plain-link share buttons, and LinkedIn posts shown as cards rather than heavy embeds. The pixel code existed, but it had five problems that would have caused trouble the day you added an ID. All are fixed:

1. **Pixel settings were never read.** The seed adapter hard-coded empty IDs. They now come from WordPress settings, or from hPanel environment variables (`META_PIXEL_ID`, `LINKEDIN_PARTNER_ID`, `LINKEDIN_CONVERSION_ID`, `CLARITY_ID`), checked against the same patterns WordPress uses.
2. **The banner would have misled visitors.** Your custom banner text says "privacy-friendly analytics". With an ad pixel on, visitors would have agreed to analytics and got ad tracking. When a pixel is configured, the banner now adds a sentence naming it ("Accepting also allows LinkedIn and Meta ad measurement…").
3. **The LinkedIn lead conversion couldn't work.** It was sent with an undefined conversion ID. It now uses the configured `linkedin_conversion_id` (new WordPress field) and is skipped when none is set.
4. **Meta got no page views.** The pixel was initialised but `PageView` was never sent. It now fires once per page, including client-side navigation.
5. **No deduplication ID, and early events lost.** Each lead now gets one `event_id`, shared by GA4, GTM and Meta (`eventID`), ready for a server-side Conversions API without double counting. Pixel queues are created the moment you accept, so a lead sent before the pixel scripts load isn't lost.

Also added:
- `rel="me"` on footer profile links (identity verification)
- the device share sheet on articles, where supported
- Meta domain verification (`META_DOMAIN_VERIFICATION` or WordPress) via the `facebook-domain-verification` meta tag
- a 30-day LinkedIn plan

## Checklist

| # | Item | Verdict | Evidence |
|---|---|---|---|
| 1 | OG + Twitter on every page, 1200×630 default | PASS | SEO crawl: every 200 page complete; `public/og.png` 1200×630. Debuggers to try after deploy: developers.facebook.com/tools/debug, linkedin.com/post-inspector |
| 2 | Profile links + `sameAs` | FIXED | `rel="me noopener noreferrer"` (e2e); `sameAs` from social settings (04) |
| 3 | Lightweight share, Web Share on mobile | FIXED | Plain links (no SDKs) + "Share via your device" when `navigator.share` exists (e2e) |
| 4 | Embeds via facades | PASS | LinkedIn posts render as static cards linking out; no third-party iframes |
| 5 | Pixels consent-gated, events mapped, deduplicated, no unhashed PII | FIXED | `analytics.spec.js`: pixels named in the banner and loaded only after Accept; Meta PageView once per route; one enquiry = one GA4 `generate_lead` + Meta `Lead` with the same `eventID` + one LinkedIn conversion. No personal data is sent to any pixel. 28/28 × 3 runs |
| 5b | Conversions API (server-side) | BACKLOG | Needs a Meta access token (your account); the `event_id` is ready for it |
| 6 | Domain verification | FIXED (code) | Meta meta tag supported. Pinterest/TikTok N/A (platforms not used). DNS records only with your approval |
| 7 | Commerce catalog feeds | N/A | No products sold |
| 8 | UTM conventions | PASS | `tracking-plan.md` and `social-plan.md`; the company footer link already carries UTMs |
| 9 | Profile audit | BLOCKED (sign-in) | Exact copy to paste in `social-plan.md` |
| 10 | Launch plan, pillars, cadence, 30-day calendar, community rules, KPIs | PASS | `social-plan.md` (all drafts, built from real site content; one capacity claim flagged for you to check) |
| 11 | Scheduling | N/A tonight | Nothing posted or scheduled; needs your approval of each post |

Regression: unit 164/164; main e2e 247 passed / 47 skipped (by design + analytics-only); analytics spec 28/28 on 3 runs; lint and build OK. The Web Vitals test allows 2 retries because of a harness race (about 1 in 60) when faking page-hide; see the test comment. No retries were needed in the final 3 runs.

## Changes made

| File | Change |
|---|---|
| `app/components/analytics/analytics.jsx` | Pixel queues at consent; lead `event_id`; Meta PageView per route (`trackPageView`); LinkedIn conversion from settings; `consentMessage()` |
| `app/lib/seed-adapter.js`, `app/lib/cms.server.js` | Tracking IDs and `metaVerification` from seed settings and env (validated) |
| `wordpress/pa-headless/includes/schema.php`, `serializers.php` | New fields: LinkedIn conversion ID, Meta domain verification |
| `app/root.jsx` | `facebook-domain-verification` meta tag |
| `app/components/footer/footer.jsx` | `rel="me"` on profile links |
| `app/routes/article/article.jsx` | Device share button |
| `tests/unit/*`, `tests/e2e/analytics.spec.js`, `tests/e2e/site.spec.js` | New tests (all failed first); CI and `TESTING.md` updated with the pixel IDs |

## Backlog

| Item | Severity | Owner | Next |
|---|---|---|---|
| LinkedIn profile: apply the headline, About, Featured and website copy | Medium | user | `social-plan.md` |
| Review and publish the 30-day drafts (check the capacity claim in #12) | Medium | user | `social-plan.md` |
| Pixels only if running ads: create in Campaign Manager / Events Manager, set the env IDs | Low | user | `social-plan.md` → Pixels |
| Meta Conversions API (server-side lead) | Low | dev + user token | Only with Meta ads |
| Re-check share previews in Meta and LinkedIn debuggers after deploy | Low | user | URLs in checklist row 1 |
