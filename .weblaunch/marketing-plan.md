# Marketing & email plan: princeantil.com

Updated 2026-12-23. This is a plan to edit, not a record of anything done. No email provider account, list, form or DNS record was created, and nothing was sent. Budget figures are **estimates**.

## Positioning

- **For** owners and eCommerce leads of mid-size stores on Adobe Commerce (Magento 2), BigCommerce or Shopify
- **who** need a faster, better-converting store, a safe replatform, or AI that does real work,
- **Prince Antil** is a hands-on solutions architect (14+ years, 3× Adobe Certified Expert, 4× BigCommerce Certified)
- **who**, unlike a large agency, builds it himself and puts agentic AI inside the store, with guardrails.

**Ideal client profile (ICP):** a store with roughly 1k–100k SKUs, an in-house eCommerce manager, and a stuck project (slow theme, old platform, failed agency). B2B and complex catalogues are a plus; the case studies prove these.

**Messaging pillars** (same as the social plan, so every channel says the same thing):
1. Fast stores that sell
2. Replatform without losing SEO or revenue
3. Agentic AI that earns its keep
4. Senior, hands-on, accountable

## Channel plan

| Channel | Role | First actions | Measured by (tracking-plan.md) |
|---|---|---|---|
| SEO / content | Main long-term source of leads | 2 articles a month from `seo-strategy.md`; expand the case studies past 300 words | Organic sessions, `generate_lead` with organic source |
| LinkedIn | Reach and trust | `social-plan.md`, 3 posts a week | `utm_source=linkedin` sessions and leads |
| Email: "Field notes" (monthly) | Stay top of mind with people not ready yet | Choose an email provider (below), add the signup form, send monthly | Subscribers, clicks, leads from `utm_medium=email` |
| AI readiness check (`/ai-readiness`) | Lead magnet that exists today | Promote it in posts and articles; follow up on results by email once the newsletter exists | Quiz completions → `generate_lead` |
| Partners | Referrals | Adobe and BigCommerce partner directories; white-label help for 2–3 agencies | Leads with "partner" in the source |
| Referrals | Cheap, high-converting | Ask every finished client for an introduction and a testimonial | Leads that say "referral" |
| Paid (optional, later) | Test only | LinkedIn ads to the AI readiness check, about $300 for one month (**estimate**), only after pixels are set up | Cost per lead |

## Email: what exists now and what to add

### Transactional (done in code this run)

| Email | Trigger | Sent by | Status |
|---|---|---|---|
| New enquiry → you | Contact form | WordPress when connected; **otherwise the site itself over SMTP** | Built and tested; needs SMTP settings |
| Confirmation → visitor | Contact form, at most 1 a day per address | Same; only with `LEAD_AUTOREPLY=1` | Built and tested; off by default |

No other transactional email exists: no accounts, passwords or orders.

### Provider choice (your decision)

| Need | Suggestion | Why |
|---|---|---|
| Lead emails only | **Hostinger Mail** mailbox `hello@princeantil.com` + SMTP | You may already have it on your plan (**check hPanel → Emails**); keeps everything with one host |
| Newsletter + lead emails | **Brevo** or **Kit (ConvertKit)** free tier | Double opt-in, preference centre, one-click unsubscribe and bounce handling built in. Both give SMTP for the lead emails too |

Whatever you choose, send from your own domain, not Gmail. Gmail's DMARC policy means a "from: …@gmail.com" sent through another server is likely to be rejected or put in spam.

### Deliverability: DNS to add (needs your approval; nothing changed)

Current records, checked with `dig` on 2026-12-23:
- `v=spf1 -all`: nothing may send as princeantil.com
- null MX (`0 .`): the domain receives no email
- no DMARC record

That is a safe state for a domain that doesn't send. Add these:

1. **Now, even before email:** `_dmarc.princeantil.com TXT "v=DMARC1; p=reject; adkim=s; aspf=s"`. This stops anyone spoofing your domain. Replace it with step 3's record once you send email.
2. **When you pick the provider:** MX, SPF and DKIM exactly as the provider shows them. For Hostinger Mail, that's hPanel → Emails → DNS records: MX `mx1/mx2.hostinger.com` and SPF `v=spf1 include:_spf.mail.hostinger.com ~all`, **to confirm in hPanel**. DKIM must be 2048-bit; providers give a CNAME or TXT. Keep a single SPF record that includes every sender.
3. **DMARC while you start sending:** `v=DMARC1; p=none; rua=mailto:dmarc@princeantil.com; fo=1`. After 4 weeks of clean reports, move to `p=quarantine`, then `p=reject`.
4. **Newsletter:** use a sending subdomain (for example `news.princeantil.com`) with its own DKIM, so newsletter complaints never affect the lead emails. One-click unsubscribe (RFC 8058 `List-Unsubscribe` + `List-Unsubscribe-Post`) comes with Brevo or Kit; keep complaints below 0.3%.
5. **Warm-up:** a new domain with a list of fewer than 500 needs no special warm-up. Send to your most engaged contacts first.

### Capture & consent (spec, to build once a provider is chosen)

- **Footer and article-end signup:**
  - fields: email only
  - button: "Get the monthly field notes"
  - a visible line: "One email a month. Unsubscribe anytime. Privacy policy."
  - Post it to the provider through a server route (consent-checked, Turnstile, rate-limited like the contact form)
  - Fire `sign_up` with `method: newsletter` (already in the tracking plan).
- **Contact form:** an optional, **unticked** "Also send me the monthly field notes" box. Store the consent time, source and wording.
- **Double opt-in for everyone** (needed for the EU, UK and Canada; simplest to apply globally).
- **No pop-up.** It would cost CLS/INP and accessibility for little gain on a portfolio site.
- **Preference centre:** the provider's hosted page, with topics (Adobe Commerce / BigCommerce / Shopify / AI) and monthly or quarterly frequency.

### Automations (full specs; build in the provider after approval)

UTM on every link: `utm_source=newsletter&utm_medium=email&utm_campaign=<flow>-<n>`

**A. Welcome series** (trigger: subscription confirmed; stop when they send an enquiry)

| # | Delay | Subject A / B | Preview | Body | CTA |
|---|---|---|---|---|---|
| 1 | 0 | "You're in: here's what to expect" / "Welcome to the field notes" | "One email a month, no fluff" | Who you are in 3 lines, what they'll get, and the best article | Read: Agentic AI where it pays off |
| 2 | +3 days | "Is your store ready for AI agents?" / "A 2-minute AI check for your store" | "No email needed" | Why readiness matters; the quiz | Take the AI readiness check |
| 3 | +7 days | "How a B2B storefront was rebuilt" / "Inside a Catalyst B2B build" | "What it took, step by step" | One case study, told as a problem → approach → result (only approved facts) | Read the case study |
| 4 | +14 days | "Got a store project stuck?" / "Want a second pair of eyes?" | "Reply to this email" | Short, personal; invite a reply or the contact form | Start a project |

**B. Lead follow-up** (trigger: enquiry received; **manual**, from your own mailbox, because these are 1:1)
- Reply within one business day (your promise on the site).
- If there's no answer after 4 days, a short nudge.
- After the call, a recap within 24 hours.
- If they're not ready, ask permission to add them to the field notes. Never add them without asking.

**C. Monthly field notes** (broadcast)
- One original insight
- One article
- One case-study lesson
- One platform news item
- Plain-text style, under 300 words

**D. Re-engagement + sunset**
- No opens or clicks for 120 days → "Still want these?", with one click to stay.
- No response in 14 days → unsubscribe automatically.

Apple Mail Privacy Protection inflates opens, so treat open rates as directional; use clicks.

**Segments:**
- by source: site, LinkedIn, quiz, contact form
- by interest topic from the preference centre
- by engagement: 30, 90 and 180 days
- lifecycle: subscriber → enquiry → client → past client

Site events reach the provider only after consent: use its form API, not a tracking pixel.

## CRO: key pages

| Page | Finding | Proposal | ICE (impact, confidence, ease; 1–10) |
|---|---|---|---|
| Home | Clear value line and proof in the hero (years, certifications). **No testimonials anywhere on the site.** | Add 3 real client quotes with name and role (from LinkedIn recommendations or clients you ask). Never write quotes yourself | 8, 8, 6 → 7.3 |
| Contact | 10 fields, but only name, email, message and consent are required. "Replies within one business day" is shown. **No booking link** (`booking_url` is empty) | Add a Cal.com or Calendly link as an option next to the form ("Prefer to talk? Book 20 minutes") | 7, 7, 9 → 7.7 |
| Contact | Budget and timeline are optional selects | A/B test hiding them behind "Add more details" to cut visible friction | 5, 5, 7 → 5.7 |
| AI readiness | A strong lead magnet already | After the result, offer "Send me this result + 3 next steps" by email (needs the provider) | 7, 6, 5 → 6.0 |
| Case studies | Several are under 300 words (SEO backlog) | Add a result line and a "Similar project? Let's talk" CTA at the end of each | 6, 7, 8 → 7.0 |
| Articles | Share buttons and related posts exist | Add the newsletter signup at the end (content upgrade: "Replatforming SEO checklist (PDF)" on the replatforming article) | 6, 6, 6 → 6.0 |
| Mobile | Mobile CTA bar exists, and is hidden while the cookie banner is open | Keep as is | — |

## 90-day calendar

| Weeks | Focus | Actions |
|---|---|---|
| 1–2 | **Launch** | Deploy; set the hPanel env (CMS or SMTP, GA4); DMARC `p=reject`; LinkedIn profile copy; launch post (social plan); add 3 testimonials and a booking link |
| 3–4 | Foundations | Pick the email provider; DNS (MX, SPF, DKIM, DMARC `p=none`); signup forms; welcome series; first field notes |
| 5–8 | Content engine | 2 articles a month; 3 LinkedIn posts a week; expand 3 case studies; partner directory listings |
| 9–12 | Optimise | Review GA4 and the provider's stats; run the booking-link and form A/B tests; decide on a $300 LinkedIn ads test (**estimate**); move DMARC to quarantine |

**Budget split, if you spend on growth (estimate):**
- 60% content time (writing, case studies)
- 20% tools (email provider: free to start; booking: free tier)
- 20% paid tests, only after the organic baseline

## KPIs and reporting

| KPI | Target (revisit at day 90) | Source |
|---|---|---|
| Qualified enquiries per month | Track the baseline, then +50% | GA4 `generate_lead`, WordPress leads |
| Enquiry → call rate | ≥ 50% | Your records |
| Site conversion rate (leads ÷ sessions) | 1–3% | GA4 |
| Newsletter subscribers | 100 by day 90 | Provider |
| Click rate per email | ≥ 3% (opens are directional only) | Provider |
| Revenue per subscriber / CAC / LTV | Only once there are paid clients from email or ads | Your records |

**Cadence:**
- weekly: a 10-minute GA4 look (leads, top pages, sources)
- monthly: a 30-minute review of this table, and one change to try
