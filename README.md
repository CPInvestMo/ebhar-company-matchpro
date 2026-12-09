# MatchPro — Ibhar Enterprises and Retaj Real Estate

Two independently buildable real-estate matching workspaces for Doha. The sandbox preview hosts both; the standalone editions each compile for a single company, expose only that company's routes and use one dedicated Cloudflare D1 binding. Shared frontend and scoring code prevent the editions from drifting.

## Status and links

- Repository: https://github.com/CPInvestMo/ebhar-company-matchpro
- Temporary sandbox preview: [Ibhar](https://3000-sbx-7f2dbe198cd1307756215827626d249b.sandbox.westus2-prod.sspark.ai/ibhar) · [Retaj](https://3000-sbx-7f2dbe198cd1307756215827626d249b.sandbox.westus2-prod.sspark.ai/retaj)
- Production: not deployed. No production databases or API credentials have been provisioned. The configured UUIDs are local development identifiers, not Cloudflare resources.

## What is included

English/Arabic navigation with RTL layout, inventory and demand dashboards, source links, searchable and filterable directories, scoring details, protected CSV listing imports and match CSV exports. The uploaded archive supplied the Ibhar inventory, Qatar requests and original matching code. Records are a **December 8, 2026 snapshot**, not a live feed. Source excerpts, original listing text and engine notes retain their source language.

Ibhar has 18 archive listings (2 sale, 16 rent): three supplied Saakin captures and two individual Property Finder agency-card captures. The other 13 now display exact-reference screenshots cropped from the supplied Supply PDF, labeled as PDF listing cards, not portal captures. Direct listing URLs are retained, including two corrected Property Finder detail URLs. Retaj has 32 advertised rental project pages collected from its official property sitemap, each with an individual browser capture and direct URL. These are catalog projects, not 32 confirmed vacant units. The MatchPro branding is from the user upload, the Ibhar seal from the supplied archive and the Retaj logo from its official property-site header. Screenshots are source evidence, not a grant to redistribute third-party photography commercially.

Each company has an independent copy of 11 demand records (9 marked active, 1 historical, 1 disqualified). Qualification now screens by transaction, documented target areas, type, known budget ceilings, bedrooms and required furnishing. Historical, disqualified, owners-only and research-only records do not rank. Unknown criteria earn no evidence points; stated starting prices are not guaranteed rents. A nearby location, broker enquiry, unspecified budget or other unresolved condition requires follow-up. Scores are evidence coverage (area 40 / price 30 / type 20 / bedrooms 10), not predicted conversion. Five Ibhar and one Retaj pair pass this initial screen; all need follow-up. Links identify the original demand post, or the source thread when no individual comment permalink was available.

## Use

The reference-based dark dashboard uses a paired agency/MatchPro lockup, pill navigation and five portfolio indicators. Supply shows two screenshot-first listing cards per row on larger screens, with prices, references and source evidence below each image. Side-by-side listing and demand cards expose source links, evidence components and checks before viewing. On small screens each pair stacks vertically. The layout does not change the matching algorithm or dataset.

Visit `/{company}` (`ibhar` or `retaj`). Open Listing directory to inspect a listing and follow its original source. Demand feed shows the request excerpt and status. Select a listing in Match explorer to see the component scores. Export matches downloads all eligible pairs for that company. The preview-only company switcher navigates between workspaces. The language toggle applies immediately.

To add more inventory: choose **Import listings**, download the template, add confirmed properties, select the CSV, and enter the Retaj import key. The dialog lists supported districts and types. Required headers: `externalRef,title,district,transactionType,propertyType,bedrooms,priceQar`; `sourceUrl` is optional. Use canonical English district names from the dialog, `rent` or `sale`, whole QAR and nonnegative integer bedroom counts. Use monthly rent for rentals and total asking price for sales. A file of 1–100 rows imports atomically; duplicate references are rejected rather than overwritten. All read views are public to visitors with the URL: do not import confidential inventory into a public preview.

## Data and routes

Hono + Cloudflare Pages advanced-mode Worker; static files are served by Pages' ASSETS binding. One D1 database per company. Both have `assets` and `demand` tables with a numeric id, a unique external reference and JSON record details. Matches are calculated from these tables, not stored separately.

- `/` redirects to the company dashboard (Ibhar in combined preview).
- `/{company}#overview`, `#assets`, `#demand`, `#matches`: dashboard and directories.
- `GET /api/{company}/workspace`: source records, district vocabulary, ranked active matches.
- `POST /api/{company}/import`: JSON `{ "rows": [...] }`, authorized by company-specific bearer key.
- `/static/*`: images, stylesheet and client bundle. The Retaj build omits Ibhar listing screenshots.

## Development and deployment configuration

From the repository root, run `npm ci`, `npm run db:local`, `npm run build`, then `pm2 start ecosystem.config.cjs`. Preview: `http://localhost:3000`. For local imports set `IBHAR_IMPORT_KEY` and `RETAJ_IMPORT_KEY` to **different** random values in an untracked `.dev.vars`; imports fail closed if the corresponding secret is missing. Local D1 state is under the ignored `.wrangler` directory.

| Edition | Build | Output | Configuration | Binding |
| --- | --- | --- | --- | --- |
| Ibhar | `npm run build:ibhar` | `dist/ibhar` | `projects/ibhar/wrangler.jsonc` | `IBHAR` |
| Retaj | `npm run build:retaj` | `dist/retaj` | `projects/retaj/wrangler.jsonc` | `RETAJ` |

For production, provision two Pages projects and two D1 databases, replace the development database IDs in the individual configuration files, apply only the matching `migrations/{company}` directory to each remote database, set that project's import secret, then publish its standalone output. Do not publish the combined preview as either agency's independent site. Decide read-access requirements before importing nonpublic information.

## Checks and next steps

`npm test` runs the supplied matching tests. After building both standalone editions, run `node scripts/check-editions.mjs` for disposable Worker/D1 tests of startup counts, agency isolation, archived-lead exclusion, import authorization, validation, atomic rollback and recalculated matches. The test never writes to the preview or a production database.

Next steps: upgrade supplied PDF evidence to current portal captures when available, recheck inventory availability and whether requesters are still searching, then configure production hosting and access. This rebuild does not include the original application's other integrations (LLM parsing, object storage), a private lead collector or CRM authentication.


## Workbook snapshot and .xlsx exports

Open `/{company}#workbook`. The **actual December 8 upload**, not the earlier pasted table, has 12 Ibhar and 14 Retaj records, ten common requests and fourteen submitted pairs. Each snapshot is read-only, separate from the evidence directory. The audit checks every within-agency combination for transaction, budget, geography, property type, area, bedroom layout and furnishing; submitted pairs that fail are retained as excluded. Passing these gates is not proof of amenities, availability or intent. Ten pairs need confirmation; four are excluded. No uploaded demand link is an individual enquiry. Only two project hyperlinks align with existing screenshots, both Retaj. The files label them project evidence, not verified units. The historical and review queues remain separate.

Two download buttons provide demand-only and match-audit workbooks (with supporting tabs) at `/static/workbook/{company}/{company}-{demand|matches}.xlsx`. The exports retain the source sheet colors, Segoe UI style, brand marks, native links and filters. To regenerate using the supplied file: `python scripts/import-workbook.py /path/to/original.xlsx` (openpyxl and Pillow required). The generator targets this workbook schema. The live portfolio's Demand feed and Match explorer each have a separate Download Excel action that fetches current D1 data at export time and includes available evidence for matches. Export time is not a source verification date.

## Source monitoring and alerts

`/{company}#monitor` displays coverage, last checks, source errors, recent discoveries and a persistent D1 notification inbox. The three `monitor_*` tables store agency-specific state. The UI polls every minute when open; browser alerts require explicit permission and an open page. There is no closed-browser Web Push, email, or WhatsApp delivery. Discovery events and source availability changes do not overwrite verified inventory or turn an enquiry into a lead. Links disappearing from a sampled page are not automatically marked as withdrawn.

`automation/scan.py` is an external scheduled job, **not** a Pages background service. The temporary preview runs it every 30 minutes using `pm2 start automation/preview.config.cjs`. That schedule stops when the sandbox goes offline. For production, run the same script (without `--preview`) on a persistent Linux/CI scheduler every 30 minutes with Python requests and beautifulsoup4. Configure `IBHAR_BASE_URL`, `RETAJ_BASE_URL`, and separate random `IBHAR_MONITOR_KEY` / `RETAJ_MONITOR_KEY` secrets; also install the corresponding key on each Worker. The job posts to `POST /api/{company}/monitor` using the agency key. `GET /api/{company}/monitor` is read only. Protect nonpublic data before production. Do not reuse import keys.

The public connectors inspect agency pages on Property Finder, Saakin, Qatar Living, the Retaj catalog sitemap and relevant Reddit posts. These are bounded samples, not exhaustive indexes. Unavailable sources are explicitly marked. Optional `MZADQATAR_PUBLIC_FEED_URL` and `FACEBOOK_PUBLIC_FEED_URL` accept owner-authorized HTTPS JSON feeds of `{"items":[{"url":"https://…","title":"…","publishable":true}]}` with platform-specific public links and no confidential content. WhatsApp/private group access is not implemented. No private messages are scraped. Continuous production coverage requires a production deployment, scheduler and any necessary platform permissions.

## Seven primary sections

The primary navigation mirrors the reference workflow in this order: Command Center (`#overview`), Supply (`#assets`), Live Demand (`#demand`), My Assets & Auto-Match (`#mine`), Qatar Google Map (`#map`), Market Intelligence (`#intel`), Valuation (`#valuation`). The metrics remain visible across sections. Supply and uploaded assets show the original listing alongside its eligible requests and their individual source links; unmatched assets remain visible. Live Demand starts with snapshot-active records. Workbook and source monitor remain available under Market Intelligence; the full match explorer remains accessible from Command Center.

The map embeds Google Maps for the selected district and provides a direct map link and local supply/demand inspector; it does not claim unit-level geolocation. Valuation uses the archived district median QAR/m² for eligible apartment sales, or the median asking price of at least two other agency records matching district, type, transaction, bedrooms and price basis. It does not substitute sale values for rents or issue a certified appraisal.

Browser regression suite: `CHROMIUM_PATH=/path/to/chromium npm run test:e2e`. It starts disposable Workers and D1 databases for both agencies, exercises each application API and seven-tab workflows, imports a test CSV through the browser, reloads and checks automatic matches, downloads Excel files, verifies monitor event deduplication and checks mobile Arabic layout. No preview/production data is changed. External platforms and Google map tile availability are outside this suite.

## Demand radar and evidence alerts — 2026-12-08

The map now plots clickable district counts on Leaflet/OpenStreetMap (agency-colored supply; blue demand). Each multi-area request counts once per named target, but unique-request totals count it once overall. Nearby inferences are not plotted as named targets. Choose a marker or district to inspect source links. Areas without confirmed coordinates remain in the list rather than being placed at a false address. Additional district centers are from the GeoNames Qatar gazetteer (CC BY 4.0, IDs in `src/marketData.ts`); Google Maps remains available as a secondary district view. Map tiles require external connectivity.

Four distinct source records were added in `0004_demand_radar`: two recent public Facebook requests, one café request with an unconfirmed publication date, and one Reddit studio discussion requiring reconfirmation. The latter two are explicitly review-only. The original workbook remains unchanged. No new eligible pair was assumed. The working register now contains 15 records in each independent database. Search snippets, other posts appearing alongside the target post, broker marketing solicitations, private content and category pages are not direct demand evidence. The MzadQatar connector now attempts its public residential wanted index (or the configured approved feed); access failures remain visible.

The monitor scheduler reconciles matches using `POST /api/{company}/match-alerts` and the existing dedicated monitor key. Notifications link both sides and are deduplicated per pair/evidence signature. The initial reconciliation records the current eligible pairs as a baseline; those are not new leads. Match eligibility excludes stale dated requests beyond 90 calendar days, future dates, and undated review records. Explicit low budgets are binding. Evidence scores are rule coverage, not calibrated probabilities. Browser notifications still require permission and an open workspace; the sandbox schedule is temporary.

Market map display: select agency supply/demand counts, median asking rent, median starting rent or median asking sale price. Selecting a district filters the screenshot gallery, source links and matching requests. District summaries describe this agency portfolio only, with separate transaction and starting-price samples and counts. No sample is shown as a dash rather than a zero price.
