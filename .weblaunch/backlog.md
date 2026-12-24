# WebLaunch backlog

| # | Skill | Item | Severity | Owner | Next step |
|---|---|---|---|---|---|
| 1 | code-review | 15 unused files + 42 unused exports (knip) | Low | dev | Approve deletion; rerun knip |
| 2 | code-review | `app/routes/home/sections.jsx` is 1,197 lines | Medium | dev | Split per section |
| 3 | code-review | semgrep: `.npmrc` lacks a minimum release age | Low | dev/user | Add supply-chain delay setting if wanted |
| 4 | code-review | Visitor IP behind Hostinger proxy (`TRUST_PROXY=1`) unverified | Medium | dev | Verify once lead delivery is configured |
| 5 | code-review | `/_headers` publicly served on Hostinger | Low | dev | FIXED in security-suite (moved to `cloudflare/`) |
| 6 | code-review | Production env not set: `CMS_URL`, `PA_SHARED_SECRET`, Turnstile keys (leads now queued, not delivered) | High | user | Set in hPanel → Environment variables; launch `cms.princeantil.com` |
| 7 | vuln-fix | osv-scanner / gitleaks / trivy not run locally (not installed) | Low | user | `brew install osv-scanner gitleaks trivy` |
| 8 | vuln-fix | Hostinger vulnerability page shows the pre-fix scan | Low | platform | Recheck after Hostinger rescans |
| 9 | baseline | Résumé PDF (and other static files) served by Hostinger without security headers | Medium | dev | security-suite: add headers for static files on Hostinger |
| 10 | baseline | Homepage desktop: axe `color-contrast` serious, 2 elements (live) | Medium | dev | FIXED in accessibility-suite (mid-animation contrast; slide-only entrance) |
| 11 | baseline | Mobile performance: home 82 (LCP 4.3 s), insights article 81 (TBT 428 ms) | Medium | dev | performance-suite |
| 12 | security-suite | TLS 1.0/1.1 accepted by hCDN; only option is "TLS 1.3 only" | Medium | user | hPanel → CDN → Security |
| 13 | security-suite | No CAA record, no DNSSEC | Low | user | Add CAA `0 issue "letsencrypt.org"` (confirm CA), enable DNSSEC |
| 14 | security-suite | WordPress admin hardening when `cms.` launches (MFA, login limits) | High (when live) | user | At WordPress setup |
| 15 | security-suite | CSP `report-to` endpoint; uptime alert on `/healthz` | Low | dev/user | See 09 report |
| 16 | accessibility-suite | Confirm "reply within 5 working days" on /accessibility | — | user | Edit in WordPress if different |
| 17 | accessibility-suite | Cookie banner keyboard + focus-not-obscured check | Medium | dev | FIXED in analytics-setup (axe clean, focus never hidden, link underlined) |
| 18 | accessibility-suite | Cal.com/Calendly widgets not assessed; résumé PDF reading order | Low | user | Manual check |
| 19 | seo-suite | Case studies under 300 words: add challenge numbers, results, quotes | Medium | user | Edit in WordPress |
| 20 | seo-suite | Verify Search Console + Bing, submit sitemap | High | user (sign-in) | analytics-setup |
| 21 | seo-suite | Confirm AI crawler policy (currently welcome all) and name 3 competitors | Low | user | Reply in chat |
| 22 | seo-suite | IndexNow ping on publish | Low | dev | Revalidate webhook + key file |
| 23 | analytics-setup | Create GA4 + Search Console + Bing, set GA4_ID / GOOGLE_SITE_VERIFICATION in hPanel, submit sitemap | High | user (sign-in) | Checklist in report 10 |
| 24 | analytics-setup | Confirm generate_lead in GA4 Realtime after setup | Medium | user | Checklist step 6 |
| 25 | analytics-setup | Ads remarketing would need an "advertising" consent choice | Low | dev | Only if running Google Ads |
| 26 | social-setup | Apply LinkedIn profile copy; review/publish the 30-day drafts (check capacity claim in #12) | Medium | user | social-plan.md |
| 27 | social-setup | Pixels + Conversions API only if running LinkedIn/Meta ads | Low | user + dev | social-plan.md → Pixels |
| 28 | marketing-email | Enquiries reach nobody live: set CMS env or SMTP env (`SMTP_HOST`/`SMTP_USER`/`SMTP_PASS`/`MAIL_FROM`/`LEAD_NOTIFY_EMAIL`), deploy, send a test enquiry | High | user | hPanel → Emails + Environment variables |
| 29 | marketing-email | DMARC `p=reject` now; MX/SPF/DKIM when a provider is chosen | Medium | user | marketing-plan.md → Deliverability |
| 30 | marketing-email | Choose newsletter provider, then signup form + welcome series | Medium | user → dev | marketing-plan.md |
| 31 | marketing-email | Add 3 real testimonials and a booking link | Medium | user | marketing-plan.md → CRO |
| 32 | performance-suite | Home mobile lab LCP 3.0 s (93): trace-level look at pre-paint style/layout | Medium | dev | 05 report |
| 33 | performance-suite | Lighthouse CI budget; re-measure live after deploy | Low | dev/user | 05 report |
| 34 | best-practices | Error + uptime monitoring (Sentry, UptimeRobot) | Medium | user → dev | 07 report |
| 35 | best-practices | Prettier in CI; runbook + CHANGELOG | Low | dev | 07 report |
| 36 | load-test | Optional Cloudflare in front; staging load test on Hostinger (ask host first) | Low | user | 08 report |
| 37 | final-qa | Privacy policy names only Google Analytics: add Meta, LinkedIn and Clarity before setting their IDs | Medium | user (legal text) | review round 2 |
