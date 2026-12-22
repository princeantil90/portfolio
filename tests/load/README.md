# Load tests (k6)

Run against a **local production build** (or a staging host you're allowed to load-test), never the live site without approval:

```bash
npm run build
PA_SHARED_SECRET=$(openssl rand -hex 32) PORT=8790 KV_FILE=/tmp/kv-load.json node server.js &
k6 run -e BASE_URL=http://localhost:8790 -e PROFILE=smoke tests/load/k6-load.js   # then load | stress | spike | breakpoint
```

- `PEAK_VUS` (default 50) sets the planned peak (see `.weblaunch/capacity-plan.md`).
- The script refuses `princeantil.com` unless `I_HAVE_APPROVAL=yes`.
- It sends no form submissions: the lead form is rate-limited (5 per 10 minutes per IP), and that limit is covered by the unit tests.
- Summaries are written to `.weblaunch/evidence/load-test/`.
