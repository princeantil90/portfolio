# Security compliance matrix: princeantil.com (OWASP ASVS 4.0.3, Level 2 scope)

The site has no user accounts, payments or uploads. Its only state-changing inputs are the contact form, a theme cookie and a signed CMS webhook. Rows for features the site does not have are N/A with the reason.

| # | Control | ASVS / OWASP | Verdict | Evidence |
|---|---|---|---|---|
| 1 | Password policy | V2.1 · A07 | N/A: no site accounts | WordPress admin passwords are managed by WordPress (see #9) |
| 2 | MFA | V2.8 · A07 | N/A on site; backlog for WordPress admin | Enable a TOTP/passkey plugin when `cms.princeantil.com` launches |
| 3 | Brute-force protection | V2.2 · A07 | PASS (forms) | Lead form: per-IP 5/10 min and 20/day, salted-hash keys (`leads.server.js:12`); webhook 30/5 min |
| 4 | Password reset | V2.5 | N/A: no accounts | — |
| 5 | Session cookies | V3.4 | PASS | Only cookie: `theme`, `HttpOnly; Secure; SameSite=Lax; Path=/` (`theme.server.js`, test `headers.test.js`) |
| 6 | OAuth/OIDC | V51 | N/A | — |
| 7 | Deny by default, server-side checks | V4.1 · A01 | PASS | Only GET loaders are public reads; every POST is validated (form token / HMAC); API loaders return 405 (`api.revalidate.js:54`, `api.set-theme.js:15`) |
| 8 | Object-level authZ (IDOR) | V4.2 · A01 | N/A: no per-user objects | Leads are write-only from the site |
| 9 | Admin area | V4.3 | BLOCKED: WordPress not yet deployed | Backlog: MFA, limit login attempts, hide `/wp-admin` behind Hostinger IP rules if feasible |
| 10 | Input validation, no injection | V5.1–5.3 · A03 | PASS | `validateLead` allowlists every field and enum (`lead-validation.js:42`); no SQL on the Node side; PHP uses `sanitize_*`; React auto-escaping |
| 11 | File uploads | V12 | N/A: no uploads | — |
| 12 | SSRF / XXE | V5.2.6, V12.6 · A10 | PASS | CMS URL comes from env only, `redirect: 'error'`; no XML parsing of user input |
| 13 | Mass assignment | V5.1.2 | PASS | Lead payload built field by field (`lead-validation.js:47`) |
| 14 | CSP | V14.4.3 · A05 | PASS | Nonce + `'strict-dynamic'`, `object-src 'none'`, `frame-ancestors 'none'`, `form-action 'self'`, `upgrade-insecure-requests`; `base-uri 'self'` (≈ `'none'` here: no `<base>` used). No `report-to` endpoint (backlog) |
| 15 | HSTS | V9.1.1 | PASS | `max-age=63072000; includeSubDomains; preload` on every Node response. Preload-list submission needs approval (hard to undo) |
| 16 | Other headers | V14.4 | PASS (HTML/JS), backlog (static files) | nosniff, Referrer-Policy, Permissions-Policy, COOP, CORP, XFO DENY on Node responses; `Server: hcdn` (no version). Hostinger serves PDF/images directly without them |
| 17 | CORS | V14.5.3 | PASS | No `Access-Control-*` headers for a foreign `Origin` (`curl -H "Origin: https://evil.example"`) |
| 18 | CSRF | V4.2.2, V13.2.3 | PASS | No cookie-authenticated actions exist; lead form needs a server-signed timer token; no state change on GET |
| 19 | SRI | V14.2.3 | N/A | No CDN-hosted scripts; third parties load via nonce + `strict-dynamic` |
| 20 | TLS | V9.1 | FAIL (platform) | TLS 1.2/1.3 OK, Let's Encrypt cert to 2027-03-22, HTTP→HTTPS 301; **TLS 1.0 and 1.1 still accepted** by Hostinger's CDN |
| 21 | DNS hygiene | V14.1 | FAIL (Low) | No CAA record, no DNSSEC; no dangling CNAMEs (`www` → hCDN). Records prepared in the report |
| 22 | Email authentication | — | PASS | Null MX, `v=spf1 -all`, `DMARC p=reject`: the domain cannot be spoofed. Revisit if email is sent from the domain (skill 12) |
| 23 | Secrets handling | V2.10, V6.4 · A02 | PASS | Env-only; none in history or client bundle; startup warns by name only (`missingSettings`) |
| 24 | Third-party inventory | V14.2.4 | PASS | See report: GA4/GTM, Clarity, LinkedIn, Meta, Turnstile, Cal.com/Calendly; all consent-gated except Turnstile |
| 25 | CI/CD | V14.1.1 | PASS | `master` protected (PR + signed commits); Actions pinned to SHAs, `contents: read`, `persist-credentials: false`; no cloud keys in CI |
| 26 | Hosting | V14.1 | PASS (partial) | Hostinger managed Node; no database exposed; no WAF/bot layer beyond app rate limits (backlog) |
| 27 | Containers | — | N/A | No containers |
| 28 | Security logging | V7.1–7.2 · A09 | FIXED | Bot blocks, Turnstile rejections, rate limits and forged webhooks now logged without IP/secret/lead data (tests in `leads.test.js`, `revalidate.test.js`) |
| 29 | Monitoring, `security.txt` | V7 · A09 | FIXED (security.txt), backlog (alerting) | `/.well-known/security.txt` added; `/healthz` ready for an uptime monitor |
| 30 | Business logic / abuse | V11 | PASS | Webhook: HMAC + timestamp + replay protection (`leads.php:37-60`); spam: honeypot, signed timer, Turnstile, rate limits |
| 31 | Privacy | — | PASS (technical), legal review flagged | Consent banner gates analytics; privacy page; lead retry queue expires after 90 days; erasure requests handled manually via contact |
| 32 | PCI DSS | — | N/A | No payments |
| 33 | Cookie consent enforcement | — | → best-practices (skill 07) | — |
