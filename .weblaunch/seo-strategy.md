# SEO strategy: princeantil.com

Prepared 2026-12-23. Goal: qualified leads (contact form, booked calls) from eCommerce store owners and agencies looking for an Adobe Commerce, BigCommerce, Shopify or AI-for-commerce specialist. Market: global, English.

**Search volumes are not included.** No keyword tool (Ahrefs, Search Console) is connected yet. Priorities below are judged on intent and fit, not measured demand. Revisit them with real Search Console data about 6 weeks after verification.

## 1. Keyword universe → URL map

| Intent | Stage | Query themes (examples) | Target URL |
|---|---|---|---|
| Navigational | — | prince antil, prince antil magento, princeantil | `/`, `/about` |
| Commercial | Decision | hire adobe commerce developer, freelance magento 2 developer, magento solutions architect | `/services` (Adobe Commerce section), `/contact` |
| Commercial | Decision | bigcommerce catalyst developer, bigcommerce b2b edition developer, bigcommerce agency alternative | `/services`, Catalyst case study |
| Commercial | Decision | shopify plus developer for hire, shopify plus migration | `/services` |
| Commercial | Consideration | hyvä theme development, magento performance optimisation | `/services`, Hyvä vs Luma post |
| Commercial | Consideration | ai shopping assistant for ecommerce, ai catalog enrichment, ai customer support agent for shopify/magento | `/ai` |
| Informational | Awareness | is hyvä worth it, magento to bigcommerce migration, replatforming seo checklist, agentic ai ecommerce use cases | `/insights/*` |
| Informational/tool | Consideration | ai readiness assessment ecommerce | `/ai-readiness` |
| Proof | Decision | headless bigcommerce case study, magento global platform case study | `/projects/*` |

**Avoid cannibalisation.** Each query theme has one owner URL. Blog posts link to the matching service section and never target "hire / developer" queries themselves.

## 2. Topic clusters

| Pillar (existing) | Cluster content (existing ✓ / proposed ○) |
|---|---|
| `/services`: Adobe Commerce & Magento 2 | ✓ Hyvä vs Luma · ○ Magento 2.4.x upgrade checklist · ○ Adobe Commerce vs Magento Open Source in 2027 · ○ Magento performance: the 10 fixes that matter |
| `/services`: BigCommerce | ✓ Catalyst case study · ○ Catalyst vs Stencil: which to build on · ○ B2B Edition setup lessons |
| `/services`: Replatforming | ✓ Replatforming without losing SEO · ✓ replatform accelerator case study · ○ Magento → BigCommerce / Shopify migration guide |
| `/ai`: AI for eCommerce | ✓ Agentic AI: where it pays off · ✓ AI readiness check · ○ AI catalog enrichment: before/after on a real catalogue · ○ What an AI shopping assistant costs to run |

## 3. First 90 days

| Weeks | Action |
|---|---|
| 1 | Deploy this branch. Verify Search Console and Bing (analytics-setup). Submit `sitemap.xml`. Request indexing for `/`, `/services`, `/ai` and `/work`. |
| 1–2 | Expand the 8 case studies past 300 words each (see report backlog): the challenge in numbers, what you built, results, and a client quote if you have permission. |
| 3–4 | Publish "Magento → BigCommerce migration guide" (pillar support, high commercial intent). |
| 5–6 | Publish "Catalyst vs Stencil". Review the first Search Console data and replace the estimated priorities above. |
| 7–8 | Publish "AI catalog enrichment before/after". Repost each article on LinkedIn, linking back. |
| 9–10 | Publish "Magento 2.4.x upgrade checklist". Refresh the 2027 dates in existing posts. |
| 11–12 | Review: which queries get impressions but low CTR → rewrite titles and descriptions. Which pages rank 8–20 → add depth and internal links. |

Cadence: one solid article every 2 weeks beats weekly thin posts.

## 4. Competitor gap

Not done: needs 3 competitors from you, such as freelancers or boutique agencies you lose deals to. Once named, compare their service pages, case-study depth and the queries they rank for (Search Console comparison or Ahrefs if connected).

## 5. Links and mentions (no paid links, no PBNs)

- **Platform directories:** Adobe Commerce/Magento partner and contributor profiles, the BigCommerce partner directory, Shopify Partners, Hyvä partner listing (if eligible). Use the same name and description everywhere.
- **Clients and partners:** an agreed "Built by Prince Antil" credit on launched stores, and case-study swaps with SharpMonks and agencies you've partnered with.
- **Community:** Magento Association / Meet Magento talks, BigCommerce community answers, GitHub (the Labs projects), conference write-ups.
- **Digital PR:** publish original data (for example, "AI readiness check: what 100 store owners answered") once the quiz has volume.
- **Unlinked mentions:** search monthly for your name and SharpMonks; ask for a link where one is missing.

## 6. Local / profile

No public storefront, so this is a service-area business: serving clients worldwide, based in Chandigarh. A Google Business Profile is optional. If you create one, use the service-area type with no address shown, and the same name, category ("Software company" / "Website designer") and description as the site. The GBP URL then goes in WordPress settings (`gbp_url`) and joins the schema's `sameAs` automatically.

## 7. AI search (GEO)

- Done already: `llms.txt`, FAQ schema on `/about`, a consistent Person and Organization entity, and quotable intros on every page.
- `robots.txt` welcomes all crawlers, AI assistants included (GPTBot, ClaudeBot, PerplexityBot, Google-Extended). **Your call:** this suits a lead-generation portfolio, because being cited by AI assistants brings enquiries. If you'd rather not have your content used for training, block `GPTBot` and `Google-Extended` only. Retrieval bots used for live answers can stay allowed.

## 8. KPIs and review

| KPI | Source | Review |
|---|---|---|
| Impressions, clicks, CTR, average position (branded vs non-branded) | Search Console | Monthly |
| Indexed pages vs sitemap URLs (target: all 22+) | Search Console → Pages | Monthly |
| Organic leads (contact submissions with `source=organic`) | GA4 + lead attribution field | Monthly |
| Rich result eligibility (Breadcrumbs, FAQ) | Search Console → Enhancements | Quarterly |
| Core Web Vitals (field) | Search Console / CrUX | Quarterly |
