# Capacity plan: princeantil.com

**Expected traffic:** an **estimate**, since there is no analytics history yet.
- Normal: under 100 visitors a day.
- Spike: a LinkedIn post or a mention might bring ~300 visitors in an hour, each staying ~3 minutes.
- That gives **~15 concurrent users** at peak (300 × 3 / 60).
- **PEAK = 50 virtual users** (3× safety); spike test at 5× = 250.

**SLOs:** p95 page < 1 s, error rate < 1%, availability 99.9%.

## Measured (local production build, 1 Node process, Apple Silicon, 2026-12-23)

| Profile | Users | Requests/s | Fail | Page p95 / p99 | Memory |
|---|---|---|---|---|---|
| smoke | 2 | 1.9 | 0% | 37 / 41 ms | 143 MB |
| load | 50 | 42 | 0% | 35 / 49 ms | 168 MB |
| stress | 150 | 82 | 0% | 40 / 70 ms | 258 MB |
| spike | 250 (sudden) | 113 | 0% | 91 / 120 ms | 161 MB after (recovered) |
| breakpoint | ramp to 1,500 req/s, no think time | **~300 req/s saturation** | 1% at stop | 944 ms / 18 s | 338 MB, still healthy |

Headroom: about 7× PEAK on this machine.

**Hostinger will differ.** Its Node apps share CPU, and LiteSpeed sits in front. Repeat `smoke` + `load` against a staging copy, or ask Hostinger before any production test (their terms restrict load testing on shared plans).

## Bottlenecks and protections

- **Every page is rendered per request.** HTML is `private, no-cache` because of the theme cookie and consent. That's fine at this scale. For a big spike, add Cloudflare (free) in front with "Cache Everything" on HTML for visitors without cookies. It would also add WAF and DDoS protection, and hide the origin IP.
- **Content:** seed/KV, so there is no database. When WordPress is connected, content is cached in KV, so the CMS isn't hit per request.
- **Forms:** rate-limited per IP (5 per 10 minutes, 20 a day); Turnstile; emails sent after the response.
- **Outbound timeouts:** CMS 10 s, SMTP 5/5/10 s, Turnstile (existing).
