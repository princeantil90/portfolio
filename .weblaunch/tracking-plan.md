# Tracking plan: princeantil.com

Updated 2026-12-23. Tool: GA4, sent directly with `gtag` (recommended: lightest), or through GTM. Use one or the other, not both, unless GTM's GA4 tag is the only GA4 source. All tracking starts only after the visitor accepts the banner.

## Goals → KPIs → events

| Business goal | KPI | Events |
|---|---|---|
| Win projects | Qualified enquiries per month; enquiry rate per visit | `generate_lead` (key event), `form_start` |
| Book discovery calls | Booking clicks | `booking_click`, `booking_click_after_lead` (key event) |
| Prove expertise | Case-study and article engagement | `page_view`, `view_case_study`, `client_showcase_click`, `credential_verify`, scroll (enhanced measurement) |
| Grow the AI offer | AI page → quiz → contact funnel | `cta_ai_quiz`, `quiz_complete`, `cta_quiz_result`, `cta_ai_contact` |
| Hiring / reputation | Résumé downloads, LinkedIn follows | `resume_download`, `resume_download_hero`, `linkedin_follow`, `linkedin_post` |
| Site quality | Field Core Web Vitals | `web_vitals` |

## Events

| Event | Trigger | Parameters | Key event | To Ads / Meta / LinkedIn |
|---|---|---|---|---|
| `page_view` | Every route change (sent manually; GA4's automatic page view is off, so no double count) | `page_location`, `page_path`, `page_title` | — | — |
| `form_start` | First input in the contact form (once per page load) | `form: contact` | — | — |
| `generate_lead` | Contact form accepted by the server | `form: contact` | **Yes** | Meta `Lead`, LinkedIn conversion (if pixels set, see social-setup) |
| `quiz_complete` | AI readiness quiz result shown | `score` (0–100) | Optional | — |
| `booking_click` / `booking_click_after_lead` | Cal.com / Calendly link | `label` | `booking_click_after_lead`: **Yes** | — |
| `cta_*` (15 placements) | CTA buttons marked `data-track` | `label` (button text) | — | — |
| `view_case_study`, `client_showcase_click`, `lab_demo`, `lab_repo`, `lab_interest` | Project and lab links | `label` | — | — |
| `resume_download`, `resume_download_hero` | Résumé PDF | `label` | — | — |
| `contact_email`, `contact_phone`, `contact_whatsapp` | mailto / tel / wa.me links | — | Optional (count as soft leads) | — |
| `click_outbound` | Any external link not covered above | `link_url` | — | — |
| `share` | Article share buttons | `method`, `content_type` | — | — |
| `web_vitals` | When CLS, INP and LCP are final (page hide) | `metric_name`, `value` (ms; CLS ×1000), `metric_id`, `metric_rating`, `non_interaction` | — | — |

GA4 enhanced measurement (turn on in the data stream) adds `scroll`, `file_download` and `video_*`. **Turn its "form interactions" off:** the site sends its own `form_start` and `generate_lead`, and GA4's version would double-count.

## Custom definitions to register in GA4

Event-scoped custom dimensions: `form`, `label`, `link_url`, `method`, `content_type`, `metric_name`, `metric_rating`, `metric_id`. Custom metrics: `value` (for `web_vitals`), `score` (quiz).

## Content groups (optional)

Derive from `page_path` in GA4 explorations: `/projects/*` = Case studies, `/insights/*` = Articles, `/services` and `/ai` = Offers, `/contact` and `/ai-readiness` = Conversion.

## Consent

- **Banner:** shown to every visitor (Hostinger doesn't give the server a visitor country, so the site takes the safe default). Choices: Accept or Decline. "Cookie settings" in the footer reopens the banner at any time.
- **Before a choice:** no Google, Clarity, LinkedIn or Meta script loads and no cookie is set. This is checked by e2e.
- **Accept:** Consent Mode v2 sets `analytics_storage` granted and `ad_storage`, `ad_user_data` and `ad_personalization` **denied**. Google Ads remarketing would need a separate "advertising" choice in the banner first.
- **Decline after accepting:** the page reloads with every tag off.

## UTM conventions

`utm_source` = platform (linkedin, newsletter, google, sharpmonks) · `utm_medium` = channel type (social, email, cpc, referral, profile) · `utm_campaign` = `yyyy-mm-topic` (for example `2027-01-hyva-guide`) · `utm_content` = placement or variant. Lowercase, hyphens, no spaces. The first UTM set of a visit is stored and attached to the lead record, so each enquiry shows its source in WordPress.

## Internal traffic

In GA4, define internal traffic by your home and office IP addresses and activate the filter. Developer traffic: GA4 DebugView only (`?debug_mode=1` isn't wired; use the Tag Assistant extension).
