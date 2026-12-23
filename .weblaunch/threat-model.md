# Threat model: princeantil.com

## Assets

| Asset | Why it matters |
|---|---|
| Leads (name, email, company, message, UTM data) | Personal data; the site's commercial purpose |
| `PA_SHARED_SECRET` (HMAC key shared with WordPress) | Lets anyone forge leads into WordPress or flush the content cache |
| `CMS_READ_TOKEN`, Turnstile secret | Read access to draft CMS content; bot protection |
| WordPress admin (`cms.princeantil.com`, planned) | Controls all published content, so it can inject HTML into every page |
| Site content and reputation | Defacement or SEO spam hurts Prince's personal brand |
| GitHub repo + Hostinger auto-deploy | Push to `master` = production deploy |

## Actors

Anonymous visitors, spam bots, scrapers/AI crawlers, a targeted attacker, a compromised npm dependency, a compromised WordPress plugin, and the owner (Prince, the only admin).

## Entry points and trust boundaries

```
Browser ──HTTPS──▶ Hostinger hCDN ──▶ LiteSpeed ──(static files)──▶ build/client
                                         └──▶ Node (server.js / Express) ──▶ React Router
                                                  ├─ GET pages (read-only, KV-cached CMS content)
                                                  ├─ POST /contact (lead form)  ──HMAC──▶ WordPress /pa/v1/leads
                                                  ├─ POST /api/set-theme (cookie)
                                                  ├─ POST /api/revalidate  ◀──HMAC── WordPress webhook
                                                  └─ GET /healthz
WordPress ──(REST, read token)──▶ Node content fetch
Third-party scripts (consent-gated): GA4/GTM, Clarity, LinkedIn, Meta, Turnstile, Cal.com/Calendly frames
```

## STRIDE per entry point

| Entry point | S | T | R | I | D | E | Controls in place |
|---|---|---|---|---|---|---|---|
| POST /contact | Bot posing as person | Oversized/malformed body | — | Lead PII in logs (fixed in 01) | Flood, spam | — | Signed timer token, honeypot, Turnstile (when keyed), per-IP limits 5/10 min and 20/day, 20 kB cap, schema validation |
| WordPress /leads | Forged lead | Replayed lead | — | — | Flood | — | HMAC + 5-min window + replay transient |
| POST /api/revalidate | Forged webhook | — | — | — | Cache-flush storm | — | HMAC + timestamp window + rate limit |
| POST /api/set-theme | Cross-site POST | — | — | — | — | — | Allowlisted values only; impact is cosmetic |
| GET pages | — | XSS via CMS HTML or query string | — | Draft content | Request flood | — | `wp_kses_post` on CMS HTML, React escaping, escaped JSON-LD, nonce CSP + `strict-dynamic`, read token server-side only |
| Static files | — | — | — | Config files readable (`/_headers`) | — | — | `dotfiles: ignore`; Node blocks `/_headers`, but LiteSpeed serves it first |
| Third-party scripts | — | Malicious tag update | — | Visitor tracking without consent | — | — | Consent gate, CSP allowlist of known origins |
| Supply chain | — | Malicious package | — | — | — | Code execution at build | Lockfile, `npm audit` + semgrep in CI, Dependabot 7-day cooldown, SHA-pinned Actions |

## Top risks (ranked)

1. **Lead delivery not configured on production.** Leads are queued in a local file on Hostinger and never reach Prince. The risk is business loss rather than an attack. Fixed in code (queue); needs `CMS_URL` and `PA_SHARED_SECRET` set.
2. **Spam floods once the site gets traffic.** Turnstile keys are unset on production, so only the timer token, honeypot and per-IP limits apply.
3. **Rate limiting keyed on the wrong IP behind Hostinger's proxy** (`TRUST_PROXY=1` unverified). If every visitor shares one IP, real people get blocked; if the IP is spoofable, the limit is bypassed.
4. **WordPress compromise once `cms.` goes live.** Admin access means content control. Needs MFA, updates and limited plugins.
5. **Repo or deploy compromise.** `master` auto-deploys. The branch is protected (PR + signed commits); the GitHub account needs 2FA.
6. **Weak TLS versions** (1.0/1.1 accepted by the CDN). Downgrade risk is low in practice but fails compliance scans.
7. **Malicious third-party tag** (GTM/pixels). Only consent-gated, CSP-allowlisted origins can load.
8. **Static files served without security headers** (résumé PDF). Low impact (a PDF can't be framed for clickjacking in a useful way), but inconsistent.
9. **Exposed build config** (`/_headers`). Discloses the header policy only, no secrets.
10. **No `security.txt`**, so a researcher has no published way to report issues.
