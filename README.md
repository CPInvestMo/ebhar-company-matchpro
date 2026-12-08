# MatchPro — Ibhar Enterprises and Retaj Real Estate

Two independently buildable real-estate matching workspaces for Doha. The sandbox preview hosts both; the standalone editions each compile for a single company, expose only that company's routes and use one dedicated Cloudflare D1 binding. Shared frontend and scoring code prevent the editions from drifting.

## Status and links

- Repository: https://github.com/CPInvestMo/ebhar-company-matchpro
- Temporary sandbox preview: [Ibhar](https://3000-sbx-7f2dbe198cd1307756215827626d249b.sandbox.westus2-prod.sspark.ai/ibhar) · [Retaj](https://3000-sbx-7f2dbe198cd1307756215827626d249b.sandbox.westus2-prod.sspark.ai/retaj)
- Production: not deployed. No production databases or API credentials have been provisioned. The configured UUIDs are local development identifiers, not Cloudflare resources.

## What is included

English/Arabic navigation with RTL layout, inventory and demand dashboards, source links, searchable and filterable directories, scoring details, protected CSV listing imports and match CSV exports. The uploaded archive supplied the Ibhar inventory, Qatar requests and original matching code. Records are a **December 8, 2026 snapshot**, not a live feed. Source excerpts, original listing text and engine notes retain their source language.

Ibhar has 18 archive listings (2 sale, 16 rent): three supplied Saakin captures and two individual Property Finder agency-card captures. The other 13 have visibly labeled record previews because the original portal screenshots were unavailable. Direct listing URLs are retained, including two corrected Property Finder detail URLs. Retaj has 32 advertised rental project pages collected from its official property sitemap, each with an individual browser capture and direct URL. These are catalog projects, not 32 confirmed vacant units. The MatchPro branding is from the user upload, the Ibhar seal from the supplied archive and the Retaj logo from its official property-site header. Screenshots are source evidence, not a grant to redistribute third-party photography commercially.

Each company has an independent copy of 11 demand records (9 marked active, 1 historical, 1 disqualified). Qualification now screens by transaction, documented target areas, type, known budget ceilings, bedrooms and required furnishing. Historical, disqualified, owners-only and research-only records do not rank. Unknown criteria earn no evidence points; stated starting prices are not guaranteed rents. A nearby location, broker enquiry, unspecified budget or other unresolved condition requires follow-up. Scores are evidence coverage (area 40 / price 30 / type 20 / bedrooms 10), not predicted conversion. Five Ibhar and one Retaj pair pass this initial screen; all need follow-up. Links identify the original demand post, or the source thread when no individual comment permalink was available.

## Use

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

Next steps: replace the 13 Ibhar archive previews with original portal captures, recheck inventory availability and whether requesters are still searching, then configure production hosting and access. This rebuild does not include the original application's other integrations (LLM parsing, object storage, notifications), a live lead collector or CRM authentication.
