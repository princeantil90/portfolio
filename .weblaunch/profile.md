# Site profile: princeantil.com

## Stack
- React Router 7 (framework mode), React 19, Vite 7, JavaScript (ESM), npm
- Rendering: SSR with streaming (`app/entry.server.jsx`), per-request CSP nonce
- Server: Express (`server.js`, `server/app.js`) on Hostinger Node.js (LiteSpeed `lsnode.js` loads the entry with `require()`)
- Also deployable to Cloudflare Pages (`functions/[[path]].js`, `npm run deploy:cloudflare`)
- Content: headless WordPress plugin `wordpress/pa-headless` (REST, HMAC-signed), fallback `wordpress/pa-headless/seed/seed.json`
- Content cache / rate limits / queued leads: file-backed KV (`server/kv-store.js`, default `~/.pa-portfolio/kv.json`)

## Commands
- Install: `npm install`; build: `npm run build`; run prod locally: `npm run preview` (PORT env, default 3000)
- Dev: `npm run dev` (port 7777); lint: `npm run lint`; unit: `npm test` (Vitest); e2e: `E2E_BASE_URL=<url> npx playwright test`

## Environments
- Production: https://princeantil.com (Hostinger, auto-deploys on push to `master` via GitHub `princeantil90/portfolio`; hCDN in front, Brotli)
- Staging: none
- Local: http://localhost:3000 (`npm run preview`)
- CMS: `cms.princeantil.com` planned, not live (site runs on seed content)

## Data layer and third parties
- Forms: contact / lead form (`app/routes/contact`), Cloudflare Turnstile, HMAC timer token, KV rate limit; leads forwarded to WordPress (`/wp-json/pa/v1/leads`)
- Env not yet set on Hostinger: `CMS_URL`, `PA_SHARED_SECRET`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` (without them leads are only logged)
- Analytics (consent-gated, all IDs empty in seed): GA4, GTM, Microsoft Clarity, LinkedIn Insight, Meta Pixel, Bing verification
- Booking embeds allowed by CSP: cal.com, calendly
- No auth, no payments, no database on the site itself

## Critical journeys
1. Land on home → read services/projects → "Let's talk" → contact form submit
2. Download résumé (PDF) from hero/about
3. AI readiness check (`/ai`) → lead
4. Read an insight article → CTA
5. Browse projects/clients → outbound client links
6. Certifications page (from footer)

## Business
- Personal brand / consultancy for Prince Antil (SharpMonks): eCommerce (Adobe Commerce, BigCommerce, Shopify) + agentic AI
- Audience: eCommerce store owners who want AI; primary conversion: lead (contact form / booked call)
- Language: English; location signal: Chandigarh, India

## Intake decisions (2026-12-22)
- Production testing: **passive only** (Lighthouse, axe, headers, crawl). Load tests and active security scans run against a local production build only.
- Integrations to set up with the user's sign-in: Google measurement (GA4, GTM, Search Console, Bing), social pixels (LinkedIn Insight, Meta), email marketing. Google Business Profile: code-side only.
- Markets: global, English.
- Git: one branch per skill (`weblaunch-<skill>`), each branched from the previous skill's branch so fixes stack. No push/PR unless asked.
