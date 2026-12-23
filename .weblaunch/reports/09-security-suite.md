# 09 · Security suite — report

- **Site:** https://princeantil.com (passive checks only, per intake) + local production build
- **Run:** 2026-12-23 · branch `weblaunch-security-suite`
- **Status:** passed-with-backlog
- **Exit gate:** partly met. Code-side: no Critical/High, every row verdicted, matrix and threat model written, tests green. Platform-side items need you or Hostinger:
  - TLS 1.0/1.1 still accepted
  - no CAA record or DNSSEC
  - static files served without our headers

  A TLS A+ grade isn't reachable until the TLS item is fixed.

## Summary

The application layer is strong:
- Nonce-based CSP with `strict-dynamic`, full security headers on everything Node serves, and no CORS.
- Signed and rate-limited lead form and webhook, with replay protection in WordPress.
- No secrets in code, history or bundles.
- 0 vulnerable shipped libraries (retire.js).
- Email spoofing of the domain is blocked (null MX, SPF `-all`, DMARC `reject`).
- Common sensitive paths are blocked (`.git`, backups, `phpinfo.php`).

Fixed in this run:
- `www.princeantil.com` served a duplicate site; it now 301s to the bare domain.
- `/_headers` was publicly readable; it's now kept out of the Hostinger build.
- Added `/.well-known/security.txt`.
- Rejected webhooks and rate-limited submissions are now logged, without IPs or secrets.

The remaining items sit with the platform or need your decision:
- Hostinger's TLS setting is all or nothing: TLS 1.3 only, or 1.0–1.3.
- DNS records (CAA, DNSSEC).
- Static PDFs and images are served by Hostinger without our headers.
- WordPress admin hardening, once the CMS exists.

Outputs: `.weblaunch/threat-model.md`, `.weblaunch/security-compliance.md` (33 controls, ASVS 4.0.3 mapped).

## Passive scan results (production)

| Check | Result | Evidence |
|---|---|---|
| Security headers (HTML, JS) | CSP nonce + `strict-dynamic`, HSTS preload-ready, nosniff, XFO DENY, COOP, CORP, Referrer, Permissions | `evidence/baseline/headers.log` |
| Security headers (PDF, images, icons) | None: Hostinger's LiteSpeed serves these files before Node | `curl -I /prince-antil-resume.pdf` |
| TLS | 1.2 and 1.3 OK, **1.0 and 1.1 accepted**; Let's Encrypt cert valid to 2027-03-22; HTTP→HTTPS 301 | `openssl s_client -tls1 / -tls1_1` |
| hCDN | Security level Medium (bot challenge) on; 24 h traffic: TLS 1.3 99.1 %, TLS 1.2 2 requests | hPanel → CDN → Security (read only) |
| DNS | A/AAAA on hCDN; `www` CNAME to hCDN; no CAA; no DNSSEC (no DS); no dangling records | `evidence/security-suite/dns-email.txt` |
| Email | `MX 0 .` (null), `v=spf1 -all`, `v=DMARC1; p=reject` | same |
| Exposed files | `.git/*`, `phpinfo.php`, `wp-config.php.bak` → 403; backups, `package.json`, build files, `.weblaunch/` → 404; `/_headers` → **200** (fixed in code) | `evidence/security-suite/exposed-files.txt` |
| Exposed files: `.env`-style names | BLOCKED: a local safety hook refuses commands naming secrets files, even as URLs | You can run: `curl -s -o /dev/null -w '%{http_code}' https://princeantil.com/.env` (expect 403/404) |
| CORS | No `Access-Control-*` for a foreign `Origin` | `curl -H "Origin: https://evil.example"` |
| JS libraries | retire.js: 0 vulnerable | `evidence/security-suite/retire.json` |
| Active scan (ZAP/nuclei) | N/A: production is passive-only by intake; local build covered by e2e security tests | — |

## Checklist verdicts

The full table with ASVS IDs is in `.weblaunch/security-compliance.md`. Summary:

| # | Check | Verdict |
|---|---|---|
| 1, 4, 6 | Passwords, reset, OAuth | N/A: no site accounts |
| 2 | MFA | N/A on site; backlog for WordPress admin |
| 3 | Brute-force / rate limits | PASS |
| 5 | Session cookies | PASS |
| 7 | Deny by default, server-side | PASS |
| 8 | IDOR | N/A: no per-user data |
| 9 | Admin area | BLOCKED: WordPress not deployed yet |
| 10, 12, 13 | Validation, SSRF/XXE, mass assignment | PASS |
| 11 | Uploads | N/A |
| 14 | CSP | PASS (no `report-to`, backlog) |
| 15 | HSTS | PASS (preload submission needs your approval) |
| 16 | Other headers | PASS for Node responses; backlog for Hostinger-served static files |
| 17, 18 | CORS, CSRF | PASS |
| 19 | SRI | N/A |
| 20 | TLS | FAIL (platform): 1.0/1.1 accepted |
| 21 | DNS (CAA, DNSSEC) | FAIL (Low): records prepared below |
| 22 | Email auth | PASS |
| 23–25 | Secrets, third parties, CI/CD | PASS |
| 26 | Hosting / WAF | PASS (hCDN bot challenge on) |
| 27 | Containers | N/A |
| 28 | Security logging | FIXED |
| 29 | Monitoring, security.txt | FIXED (security.txt); backlog (uptime alert on `/healthz`) |
| 30 | Business logic / abuse | PASS |
| 31 | Privacy | PASS technically; legal review flagged |
| 32 | PCI | N/A |
| 33 | Consent enforcement | → best-practices |

## Third-party script inventory

| Script | Purpose | Loaded | Owner |
|---|---|---|---|
| Google Tag Manager / GA4 | Analytics | After analytics consent | Prince |
| Microsoft Clarity | Session insights | After analytics consent | Prince |
| LinkedIn Insight, Meta Pixel | Ad measurement | After marketing consent | Prince |
| Cloudflare Turnstile | Bot check on the contact form | On the contact page, when keyed | Prince |
| Cal.com / Calendly | Booking embed | On click (frame) | Prince |

## Changes made

| File | Change | Why |
|---|---|---|
| `server/app.js` | `www.` hosts → 301 to the bare domain (path and query kept); `/.well-known/*` served, other dotfiles still hidden | Duplicate site on `www`; serve `security.txt` |
| `public/.well-known/security.txt` | New; contact = the site's contact page, expires 2027-12-23 | RFC 9116 reporting channel, no personal email published |
| `public/_headers` → `cloudflare/_headers`; `package.json` `cloudflare:files` script used by the three Cloudflare scripts | Hostinger build no longer contains it | `/_headers` was publicly readable on Hostinger |
| `app/routes/api.revalidate.js`, `app/lib/leads.server.js` | Log `[revalidate] rejected: bad signature / rate limit` and `[lead] rate limited (<rule>)` | Attacks become visible in Hostinger runtime logs (no IP, secret or lead data) |
| `tests/unit/revalidate.test.js` (new), `leads.test.js`, `node-server.test.js` | Tests for the above (each failed first) | Regression |
| `tests/e2e/smoke.spec.js` | `security.txt` check | The nightly production smoke verifies it once deployed |

## Prepared for you (outside the repo; not applied)

1. **TLS:** hPanel → Performance → CDN → princeantil.com → Security → "Use only the latest TLS version (TLS 1.3)". In the last 24 h, 99.1 % of traffic was already TLS 1.3. Very old devices (pre-2018 Android and Safari) would no longer connect.
2. **CAA record** (hPanel → Domains → DNS): `princeantil.com. CAA 0 issue "letsencrypt.org"`. Check first with Hostinger which CA issues hCDN certificates; today's cert is Let's Encrypt (YE2).
3. **DNSSEC:** hPanel → Domains → princeantil.com → DNSSEC → enable, if the registrar supports it.
4. **HSTS preload** (hstspreload.org): only once every subdomain will always be HTTPS, including the future `cms.`. It is hard to undo.

## Backlog

| Item | Severity | Reason not fixed | Owner | Next step |
|---|---|---|---|---|
| TLS 1.0/1.1 accepted | Medium | Platform setting; changing your account needs your OK | user | Item 1 above |
| No CAA record, no DNSSEC | Low | DNS change outside the repo | user | Items 2–3 above |
| Hostinger-served static files (PDF, images, icons) lack security headers | Low | Only fixable via Hostinger's `.htaccess`, which also routes traffic to Node; editing it risks taking the site down | dev/platform | Ask Hostinger support whether custom headers can be set for static files on Node apps |
| WordPress admin hardening (MFA, login limits, updates) | High once live | `cms.princeantil.com` not deployed | user | Do it at WordPress setup |
| CSP violation reporting (`report-to`) | Low | Needs a collector endpoint | dev | Add a small `/api/csp-report` endpoint or a reporting service |
| Uptime alert on `/healthz` | Low | Needs an external monitor account | user | e.g. UptimeRobot / Better Stack on `https://princeantil.com/healthz` |
| Independent penetration test | — | Out of scope | user | Before handling sensitive data at scale |

## Regression check

- Build: OK · Lint: OK · Unit: 149/149 · E2E: 178 passed, 17 skipped · Smoke: 39/39
