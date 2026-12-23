# Marketing measurement: princeantil.com

Updated 2026-12-23. Business: an independent eCommerce & AI solutions architect selling projects to store owners and agencies worldwide.

## North star

**Qualified enquiries per month.** These are `generate_lead` events you mark as a real opportunity in WordPress (leads include their UTM source).

Targets are placeholders until you have 4 weeks of data. Starting guesses: 0.8–1.5% of sessions start the form, and half of those send it.

## Funnel KPIs

| Stage | Metric | Source |
|---|---|---|
| Reach | Organic impressions and clicks; LinkedIn post impressions | Search Console, LinkedIn |
| Visit | Sessions by channel; landing pages | GA4 Acquisition |
| Engage | Case-study views per session; engaged sessions; quiz completions | GA4 |
| Convert | `form_start` → `generate_lead` rate; `booking_click_after_lead` | GA4 key events |
| Win | Enquiries marked qualified; projects won | WordPress leads, your notes |
| Quality | `web_vitals` rating "good" share for LCP/INP/CLS | GA4 custom report |

## Attribution

GA4's data-driven attribution, plus the lead's stored UTM source, which is the most reliable for a low-volume B2B site. All links you control get UTMs per `tracking-plan.md`: LinkedIn posts, the newsletter, partner profiles, email signature, GBP website link.

## Audiences (for later; Ads consent needed first)

Case-study viewers without an enquiry · quiz completers · `/ai` visitors · returning visitors (3+ sessions).

## A/B ideas (test one at a time; this traffic is low volume, so run each for at least 4 weeks)

1. **Homepage hero CTA wording.** "Discuss a project" vs "Get a free store audit". Hypothesis: a concrete offer raises `form_start`.
2. **Case studies.** Results-first summary box at the top vs current. Hypothesis: more `cta_case_study` clicks.
3. **Contact form.** Optional budget field visible vs hidden. Hypothesis: fewer but better-qualified leads.

## Cadence

- **Weekly (10 min):** a GA4 or Looker Studio overview of leads, sources and top pages.
- **Monthly (45 min):** KPI table against target, Search Console queries, content plan adjustments (see `seo-strategy.md`).
- **Quarterly:** Core Web Vitals, audiences, test results.

## Looker Studio dashboard spec

Pages: 1) Overview (sessions, leads, lead rate, by week); 2) Acquisition (channel, source/medium, campaign → leads); 3) Content (case studies and articles by views and CTA clicks); 4) Funnel (`page_view` → `form_start` → `generate_lead`); 5) Organic (Search Console queries, CTR, position); 6) Web Vitals (rating share per metric). Build it from the GA4 + Search Console connectors once the properties exist.

## 90-day plan (with SEO and email)

- **Weeks 1–2:** create the properties and set the IDs (checklist in report 10). Verify Search Console. Confirm leads arrive with a source.
- **Weeks 3–6:** publish two pillar articles (seo-strategy), share each on LinkedIn with UTMs, and start the newsletter (marketing-email).
- **Weeks 7–12:** first A/B test (hero CTA). Monthly review. Adjust content toward the queries and pages that bring qualified leads.
