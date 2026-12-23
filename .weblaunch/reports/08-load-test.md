# 08 · Load test: report

- **Run:** 2026-12-23, branch `weblaunch-load-test`
- **Target:** **local production build only**, as agreed at intake (production testing is passive only)
- **Status:** passed-with-backlog
- **Exit gate (local):** met.
  - The load profile at PEAK (50 users) meets every threshold.
  - Stress (3×) and spike (5×) had 0% errors and recovered without a restart.
  - The breakpoint (~300 req/s) is about 7× PEAK, well above the 1.5× required.
  - **Not run:** soak (1–4 h, needs your OK) and anything on Hostinger.

Details and the numbers table are in `.weblaunch/capacity-plan.md`. The scripts are `tests/load/k6-load.js` and `tests/load/README.md`; raw summaries are in `evidence/load-test/`.

| # | Item | Verdict |
|---|---|---|
| 1 | CDN caching | PASS for static assets (immutable, LiteSpeed). HTML not edge-cached: BACKLOG (Cloudflare, optional) |
| 2 | App caching | PASS: content cached in KV; no per-request CMS calls |
| 3 | Database | N/A (no database on the request path) |
| 4 | Async work | PASS: lead emails after the response (12); leads queued |
| 5 | Autoscaling | N/A on Hostinger shared Node: one process; capacity measured instead |
| 6 | Rate limiting | PASS: lead form 429s with a friendly message (unit tests) |
| 7 | Timeouts / retries | PASS: CMS 10 s, SMTP 5–10 s, queue retries for leads |
| 8 | Graceful degradation | PASS: seed fallback when the CMS is down; branded 500 |
| 9 | WAF / DDoS | BACKLOG: Hostinger's built-in protection only; Cloudflare recommended for launch spikes |
| 10 | Payload efficiency | PASS: Brotli live; HTML ≤ 45 KB compressed |
| 11 | Third-party limits | PASS: Turnstile and SMTP are only called on form submit, which is rate-limited |
| 12 | Monitoring / alerts | BACKLOG (07): uptime + error monitoring |
| 13 | Runbook | BACKLOG (07): include "put Cloudflare in front / roll back the PR" |

## Backlog

| Item | Severity | Owner |
|---|---|---|
| Optional: Cloudflare in front (WAF, DDoS, HTML edge cache for cookie-less visitors) | Low | user (DNS) |
| Smoke + load against a Hostinger staging copy, or ask Hostinger first | Low | user |
| Soak test (1–4 h) if traffic grows | Low | dev |
