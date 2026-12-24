# 12 · Marketing & email: report

- **Site:** princeantil.com (local production build; DNS checked passively)
- **Run:** 2026-12-23, branch `weblaunch-marketing-email`
- **Status:** passed-with-backlog
- **Exit gate:**
  - Met in code: every transactional email is templated and tested, and the plan is written.
  - **BLOCKED on you:** choosing an email provider, the DNS records (handed over exactly, in `marketing-plan.md`), and a live test send. This ran overnight without you; those are your account and your DNS.

## Summary

**The most important finding is a live gap.** WordPress isn't connected on the live site, so every enquiry is stored in the queue and **nobody is told**. The "new enquiry" email and the visitor confirmation exist only in WordPress. The setting that would fix it (backlog #6) needs the CMS to be launched first.

So the site can now send both emails itself over any SMTP service (Hostinger Mail, Brevo, Resend, SES):
- The owner notification has Reply-To set to the visitor.
- The confirmation is sent only when switched on, at most one a day per address, and never repeats what was typed, so the form can't be used to message strangers.
- Sending happens after the response, so the visitor never waits.
- A mail failure never loses the lead; it is logged by error code only.
- When WordPress is connected later, it stores the queued leads but **doesn't email them twice**.
- The server now warns at startup when enquiries would reach nobody.

The domain itself is set up correctly as "sends no email": `v=spf1 -all` and a null MX. It has no DMARC record yet, and adding `p=reject` now is a one-line protection against spoofing. Everything else (provider, newsletter, automations, CRO) is specified in `marketing-plan.md`.

## Checklist

| # | Item | Verdict | Evidence |
|---|---|---|---|
| 0 | Provider / access | BLOCKED (your choice) | No account touched overnight. Options and a recommendation in the plan |
| 1.1 | Separate sending subdomain for marketing | N/A now | Specified (`news.` subdomain) for when the newsletter starts |
| 1.2 | SPF / DKIM / DMARC | BLOCKED (DNS approval) | `dig` (2026-12-23): SPF `-all`, null MX, **no DMARC**. Exact records handed over in the plan |
| 1.3 | One-click unsubscribe | N/A now | Transactional only; specified for the newsletter (provider-built, RFC 8058) |
| 1.4 | Warm-up, bounces, suppression | N/A now | Plan: small list, no warm-up needed; provider handles suppression |
| 2.1 | Inventory of system emails | PASS | Exactly 2: enquiry → owner, confirmation → visitor. No accounts, passwords or orders exist |
| 2.2 | Responsive, accessible templates + plain text | FIXED | `app/lib/mailer.server.js`: `lang`, `role="presentation"`, title, preheader, multipart text + HTML (checked with nodemailer's MIME builder). axe found nothing at 375 and 1024 px, with no sideways scroll (`evidence/marketing-email/*.png`) |
| 2.3 | From / Reply-To, legal footer, no secrets | FIXED | `MAIL_FROM`; Reply-To = visitor; footer explains why it was sent and that there is no mailing list; no links with tokens |
| 2.4 | Injection and abuse | FIXED | All input HTML-escaped; CR/LF stripped from the subject and name (test: no injected `Bcc:` header); confirmation never echoes the message; 1 a day per address (salted hash in KV) |
| 2.5 | Tested (send asserted with the right content) | PASS | 10 new unit tests in `mailer.test.js` and `leads.test.js`, all failing first. Real server run with an unreachable SMTP server: success shown in 136 ms, the lead kept, the log says `[mail] notification failed: ESOCKET`, and 0 log lines with personal data |
| 2.6 | Live delivery through a real mailbox | BLOCKED | Needs your SMTP login. Then send one enquiry and check that both emails arrive and pass SPF/DKIM/DMARC (Gmail → Show original) |
| 2.7 | Queue, retries, logging without PII | PASS | Lead queued before any send; WordPress retry queue unchanged; `notified` flag prevents duplicate emails (WordPress `leads.php`) |
| 3.1 | Signup forms | BLOCKED (provider) | Specified: footer and article-end, email only, no pop-up |
| 3.2 | Consent, double opt-in, records | PASS (contact) / spec (newsletter) | Contact form: required consent, privacy link (existing). Newsletter: unticked box, double opt-in, consent time + source |
| 3.3 | Bot protection and analytics events | PASS | Contact: Turnstile + honeypot + signed timer + rate limit; `generate_lead`/`form_start` (10). Newsletter reuses the same route pattern + `sign_up` |
| 3.4 | Preference centre | Spec | The provider's hosted page; topics + frequency |
| 4 | Automations | Spec ready | Welcome (4 emails with A/B subjects, preview, CTA, UTM), manual lead follow-up, monthly field notes, re-engagement + sunset |
| 5 | Segmentation | Spec | Source, interest, engagement (30/90/180), lifecycle; consent-aware sync |
| 6 | CRO and lead magnets | PASS (audit) | 6 page findings with ICE scores. Top 2: **real testimonials** (none on the site) and a **booking link** (empty setting). The AI readiness check is the lead magnet |
| 7 | Marketing plan | PASS | `marketing-plan.md`: positioning, ICP, pillars, channels tied to the tracking plan, 90-day calendar, budget (marked estimate), KPIs, cadence |

Regression:
- unit tests 178/178
- e2e 247 passed / 47 skipped (by design + analytics-only)
- lint and build OK
- `npm audit --omit=dev`: 0 vulnerabilities after adding `nodemailer@11.1.0`, which is loaded only on the server, only when SMTP is set

## Changes made

| File | Change |
|---|---|
| `app/lib/mailer.server.js` (new) | SMTP config from env, lazy transport, notification + confirmation templates |
| `app/lib/leads.server.js` | Sends the emails in the background when WordPress isn't connected; marks queued leads as notified; per-address confirmation limit |
| `app/routes/contact/route.js` | Passes the host's `waitUntil` so sending happens after the response |
| `server/app.js`, `server.js` | Startup warning when enquiries would reach nobody |
| `wordpress/pa-headless/includes/leads.php` | Doesn't email leads that were already emailed |
| `README.md` | The new SMTP and tracking-ID environment variables |
| `package.json` | `nodemailer` |
| `tests/unit/mailer.test.js` (new), `leads.test.js`, `node-server.test.js` | New tests |

## Backlog

| Item | Severity | Owner | Next |
|---|---|---|---|
| **Enquiries reach nobody on the live site.** Set either the CMS (`CMS_URL` + `PA_SHARED_SECRET`) or SMTP (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `LEAD_NOTIFY_EMAIL`, optional `LEAD_AUTOREPLY=1`) in hPanel, deploy, then send a test enquiry | **High** | user | Mailbox: hPanel → Emails |
| DMARC `p=reject` TXT now; later MX/SPF/DKIM for the chosen provider | Medium | user (DNS) | `marketing-plan.md` → Deliverability |
| Choose the newsletter provider; then build signup + welcome series | Medium | user, then dev | Plan → Capture, Automations |
| Add 3 real testimonials and a booking link | Medium | user | Plan → CRO |
