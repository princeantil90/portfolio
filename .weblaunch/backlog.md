# WebLaunch backlog

| # | Skill | Item | Severity | Owner | Next step |
|---|---|---|---|---|---|
| 1 | code-review | 15 unused files + 42 unused exports (knip) | Low | dev | Approve deletion; rerun knip |
| 2 | code-review | `app/routes/home/sections.jsx` is 1,197 lines | Medium | dev | Split per section |
| 3 | code-review | semgrep: `.npmrc` lacks a minimum release age | Low | dev/user | Add supply-chain delay setting if wanted |
| 4 | code-review | Visitor IP behind Hostinger proxy (`TRUST_PROXY=1`) unverified | Medium | dev | Verify once lead delivery is configured |
| 5 | code-review | `/_headers` publicly served on Hostinger | Low | dev | Exclude from Hostinger build |
| 6 | code-review | Production env not set: `CMS_URL`, `PA_SHARED_SECRET`, Turnstile keys (leads now queued, not delivered) | High | user | Set in hPanel → Environment variables; launch `cms.princeantil.com` |
| 7 | vuln-fix | osv-scanner / gitleaks / trivy not run locally (not installed) | Low | user | `brew install osv-scanner gitleaks trivy` |
| 8 | vuln-fix | Hostinger vulnerability page shows the pre-fix scan | Low | platform | Recheck after Hostinger rescans |
