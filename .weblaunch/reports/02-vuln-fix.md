# 02 · Vulnerability fixing — report

- **Site:** princeantil.com (repo + dependencies)
- **Run:** 2026-12-22 · branch `weblaunch-vuln-fix`
- **Status:** passed-with-backlog
- **Exit gate:** met. 0 Critical/High vulnerabilities, 0 live secrets, build and tests green, CI scanning added. Two scanners (gitleaks, trivy) not run locally; covered by semgrep `p/secrets`, GitHub secret scanning and a history grep.

## Summary

Dependency scans are clean: `npm audit` reports 0 vulnerabilities after the earlier `undici`/`ws` overrides and Vite 7 upgrade (which cleared Hostinger's 18 reported advisories), and GitHub reports 0 open Dependabot and 0 secret-scanning alerts. Semgrep OWASP Top 10 + secrets found no exploitable code issue: the 3 raw-HTML sinks render WordPress-sanitised HTML or escaped JSON-LD (regression test exists). Fixed the supply-chain findings: CI actions pinned to commit SHAs, Dependabot added with a 7-day cooldown, and CI now fails on high/critical audit results and semgrep errors.

## Scan results

| Scanner | Before | After | Evidence |
|---|---|---|---|
| `npm audit` (all deps) | 0 (18 in Hostinger's scan of the previous `master`, fixed in PR #2) | 0 | `evidence/vuln-fix/npm-audit.json` |
| GitHub Dependabot alerts (open) | 0 | 0 | `gh api repos/princeantil90/portfolio/dependabot/alerts` |
| GitHub secret scanning alerts | 0 | 0 | `gh api …/secret-scanning/alerts` |
| semgrep `p/owasp-top-ten` + `p/secrets` | 6 (2 mutable action tags, 1 `.npmrc`, 3 HTML sinks) | 4 (1 `.npmrc`, 3 triaged HTML sinks), 0 ERROR | `semgrep.json`, `semgrep-after.json` |
| Git history credential grep | 0 | 0 | code-review item 7 |
| osv-scanner, gitleaks, trivy | BLOCKED: not installed; installing needs approval | n/a | Install: `brew install osv-scanner gitleaks trivy` |

## Triage

| Finding | Location | Severity | Reachable / shipped | Verdict |
|---|---|---|---|---|
| `github-actions-mutable-action-tag` | `.github/workflows/ci.yml:16-17` | Medium | CI only | FIXED: pinned to SHAs `3d3c42e…` (checkout v7.0.1), `8fccf15…` (setup-node v7.2.0); `persist-credentials: false` |
| `dependabot-missing-cooldown` (introduced by the new config) | `.github/dependabot.yml` | Medium | n/a | FIXED: `cooldown.default-days: 7` |
| `npm-missing-minimum-release-age` | `.npmrc:1` | Medium | Installs | Backlog: `.npmrc` is hook-protected and not read; Dependabot cooldown covers automated updates |
| `react-dangerouslysetinnerhtml` ×3 | `prose.jsx:47`, `article.jsx:104`, `sections.jsx:370` | Warning | Shipped | Accepted: CMS HTML passes `wp_kses_post` (`serializers.php:19`); JSON-LD via `serializeJsonLd` escapes `<`, `>`, `&` (test `tests/unit/content.test.js:9`) |
| WordPress plugin dependencies | `wordpress/pa-headless` | n/a | n/a | N/A: no Composer dependencies |
| wpscan | — | n/a | n/a | N/A: no deployed WordPress yet (`cms.princeantil.com` not live) |

## Changes made

| File | Change | Why |
|---|---|---|
| `.github/workflows/ci.yml` | Actions pinned to SHAs; `npm audit --audit-level=high` step; `sast` job running semgrep OWASP + secrets with `--error` | Prevent recurrence; semgrep finding |
| `.github/dependabot.yml` | Weekly grouped npm + Actions updates with 7-day cooldown | Keep dependencies patched, avoid freshly-hijacked releases |

## Secrets to rotate

None. No secret was ever committed (history grep, semgrep `p/secrets`, GitHub secret scanning all 0).

## Backlog (not fixed in this run)

| Item | Severity | Reason not fixed | Owner | Next step |
|---|---|---|---|---|
| osv-scanner / gitleaks / trivy not run | Low | Not installed; install needs approval | user | `brew install osv-scanner gitleaks trivy`, then rerun vuln-fix |
| `.npmrc` minimum release age | Low | File is protected from reading | user | Add `min-release-age=7` (npm 11+) if desired |
| Hostinger vulnerability page still lists the old scan | Low | Hostinger rescans on its own schedule | platform | Recheck hPanel → Security → Vulnerabilities after the next scan |

## Regression check

- Build: OK · Lint: OK · Tests: 137/137 · `npm audit --audit-level=high`: exit 0 · semgrep CI gate (`--error --severity ERROR`): exit 0 · YAML parse: OK
