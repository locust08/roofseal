# Astro Enquiries Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port enquiries to the Astro + EmDash site: the Contact Us and Quote List pages, `POST /api/submit-enquiry`, private storage in their own D1 tables, and an admin-only enquiries screen.

**Architecture:** Enquiries are not an EmDash collection (every editor could read one). Two plain D1 tables (`rf_enquiries`, `rf_enquiry_limits`) are created on first use. Validation and address handling are pure modules in `astro/src/lib/`, shared with tests. The two pages follow the page pattern already used (single-entry copy collection `page_contact`, one React root, `client:load`). The admin screen is a protected Astro route that refuses by itself, because EmDash only identifies the user outside `/_emdash`.

**Tech Stack:** Astro 7.4.14, EmDash 1.7.1, Cloudflare D1 (`DB` binding, `cloudflare:workers` env), React 19, node:test.

**Spec:** `docs/superpowers/specs/2026-12-09-astro-emdash-design.md` (section "Enquiries"); caveats from `docs/superpowers/specs/2026-12-09-astro-emdash-spike-results.md` ("Things the real build must handle"). Live code being ported: `src/enquiries/{submission,shared,client-address,collections}.ts`, `src/components/sites/roofseal/{enquiry/EnquiryPage.tsx,shared/EnquiryForm.tsx}`, tests `tests/enquiries.test.ts` and `tests/enquiry-http.test.mjs`. Spike reference code: `git show spike/astro-emdash:spikes/emdash/src/pages/api/submit-enquiry.ts` and `.../studio/enquiries.astro`.

## Global Constraints

- Same validation, origin check, 16 KiB limit, honeypot, idempotency and five-per-15-minutes limit as `src/enquiries/submission.ts`; same status codes (201 created, 200 repeat, 400, 403, 409, 413, 415, 429 with `Retry-After: 900`, 503) and the same error texts.
- The consent sentence and the enquiry and project type options stay in code (`ENQUIRY_CONSENT`, `ENQUIRY_TYPES`, `PROJECT_TYPES`).
- Enquiries are readable only by admins (EmDash role 50). An editor (role 40) and a visitor cannot open the screen or use any of its actions.
- Every POST outside `/_emdash` checks `Origin` itself against `EMDASH_SITE_URL` (dev: the request origin; unset in production: refuse with 503), plus `ENQUIRY_ALLOWED_ORIGINS` for the enquiry route. Pages outside `/_emdash` refuse access themselves.
- Pages answer `Cache-Control: no-store` for anything holding enquiry data. Delivery columns are kept (`pending`, 0 attempts); no delivery is enabled.
- Contact and quote form drafts live in `sessionStorage`; page changes are full page loads.
- Rate-limit key: the signed proxy address (`ROOFSEAL_PROXY_SECRET`, `x-roofseal-client-ip`, 5-minute signature window) else `ENQUIRY_IP_HEADER` else `shared`.
- Never log request bodies or personal data.
- TypeScript strict, no `any`; client components must not import `emdash` or `cloudflare:workers` (`client-imports.test.mjs` checks).
- Tests run against the dev server (`npm test --prefix astro`, port 4322); commits end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- Two identical submissions sent at once store one row; a repeated reference with a changed body is 409 (Task 2).
- A quote for a product that is unpublished or missing is refused with the "no longer available" message and stores nothing, even when the sender holds an admin cookie (Task 2).
- A saved quote list from the current site (items with numeric `id`) still shows, can be removed, and submits (Task 3).
- A message containing `<script>` or `&` shows as written on the admin screen and nowhere executes (Task 6).
- An editor cannot read, change status, add notes or delete, including by direct POST, and a cross-origin POST from an admin cookie is refused (Task 6).
- An empty or loading quote list shows no form and no `NaN`/blank card; a draft typed into the form survives a page change and is cleared after success (Tasks 3, 5).
- Invalid submissions use up a rate slot (as live), but a repeat of an already saved one does not (Task 2).

## Rulings made while planning

- **Tables:** `rf_enquiries` holds one row per enquiry with the products as JSON text (`[{title, slug}]`; the old numeric `productId` is not needed). Delivery fields are flat columns (`email_status`, `email_attempts`, `email_last_attempt_at`, `email_next_attempt_at`, `email_last_error`, `email_provider_id`, and the same with `sheet_`). Created with `CREATE TABLE IF NOT EXISTS` on first use, so local dev, tests and the deployed database need no separate migration step.
- **Quote identity is the product slug.** The form sends `productSlugs` (not Payload numeric ids); the server keeps only published products. Saved lists from the current site (numeric `id`) are read by slug.
- **Copy:** one single-entry collection `page_contact` holds the copy of both pages (the quote page is a view of the same enquiry flow). Address, email, phones and hours come from `site_settings`. The map embed, the consent sentence and the select options stay in code.
- **Importing the existing enquiries** from the live database is a cutover step (stage 6): it needs the final table; the format above is the contract.
- **Admin screen** is a protected Astro route (`/studio/enquiries`), not an EmDash plugin page; it is not linked from the public site. Its link from the EmDash admin is a cutover documentation item.
- **No sitemap / robots** work here (parity stage). The contact and quote pages are indexable, as live.

---

### Task 1: Pure enquiry modules

**Files:**
- Create: `astro/src/lib/enquiry.ts`, `astro/src/lib/client-address.ts`, `astro/src/lib/public-origin.ts`
- Test: `astro/tests/enquiry-lib.test.mjs`

**Interfaces:**
- Produces: `ENQUIRY_CONSENT`, `ENQUIRY_TYPES`, `PROJECT_TYPES` (same values as `src/enquiries/shared.ts`); `type EnquiryInput = { reference; kind: "contact"|"quote"; name; email; phone; company; message; productSlugs: string[]; enquiryType; state; projectType; projectLocation; estimatedRequirements }`; `class InvalidInput extends Error`; `validateEnquiry(data: unknown): EnquiryInput` (throws `InvalidInput`); `readLimitedBody(request: Request, max = 16384): Promise<unknown>` (throws `RangeError` over the limit, `InvalidInput` on bad JSON); `requestHash(input: EnquiryInput): string` (sha-256 hex of `JSON.stringify(input)`); `enquiryClientAddress(request, env, now = Date.now()): string` (port of the live function, same header names); `publicOrigin(configured: string | undefined, requestOrigin: string, dev: boolean): string | null`; `allowedOrigins(env, requestOrigin, dev): string[] | null`.

- [ ] **Step 1: Write the failing tests** (`enquiry-lib.test.mjs`, import the `.ts` files like `lexical.test.mjs` does):
  - valid contact and valid quote inputs are accepted and trimmed; email is lower-cased; duplicate slugs are removed and sorted.
  - rejected (each its own assertion): bad uuid reference, non-v4 uuid, `consent` not `true`, non-empty `website`, email `a@b`, phone `abc`, phone with fewer than 5 digits, quote with no slugs, contact with slugs, 26 slugs, slug `A B`, unknown enquiry type, unknown project type, control character in name, name of 1 character, message of 4 characters, array or `null` body.
  - `readLimitedBody` accepts 16384 bytes and throws `RangeError` at 16385; invalid JSON throws `InvalidInput`.
  - `requestHash` is equal for equal input and differs when one field changes.
  - `enquiryClientAddress`: a correctly signed header set (HMAC-SHA256 over `timestamp\naddress\nMETHOD\npath+search`, hex) returns the address; wrong signature, stale timestamp (> 300000 ms) and non-IP address return `shared`; `ENQUIRY_IP_HEADER` is used only when set and the signature is absent.
  - `publicOrigin`: configured URL → its origin; unset in production → `null`; unset in dev → request origin. `allowedOrigins` returns the public origin plus the comma-separated `ENQUIRY_ALLOWED_ORIGINS`, or `null` when the public origin is `null`.
- [ ] **Step 2: Run** `node --test --test-force-exit tests/enquiry-lib.test.mjs` from `astro/`. Expected: FAIL (modules missing).
- [ ] **Step 3: Implement** the three modules by porting `validate`, `readBody` and `enquiryClientAddress` from `src/enquiries/` (productIds → productSlugs with `/^[a-z0-9-]{1,120}$/`, max 25; keep every other rule and limit verbatim).
- [ ] **Step 4: Run** the test file. Expected: PASS. Run `npx astro check` (0 errors).
- [ ] **Step 5: Commit** `astro: enquiry validation and address modules`.

### Task 2: Storage and `POST /api/submit-enquiry`

**Files:**
- Create: `astro/src/lib/enquiry-store.ts`, `astro/src/pages/api/submit-enquiry.ts`
- Test: `astro/tests/enquiry-api.test.mjs`

**Interfaces:**
- Consumes: Task 1 modules; `getEmDashEntry("products", slug)` (published-only gate: also check `entry.data.status === "published"`; see `content/catalogue.ts` for the shape).
- Produces: `ensureEnquiryTables(db: D1Database): Promise<void>` (idempotent, once per isolate); `reserveSlot(db, key: string, now: Date): Promise<boolean>` (atomic `INSERT … ON CONFLICT DO UPDATE SET count = count + 1 WHERE count < 5 RETURNING`; also deletes `rf_enquiry_limits` rows older than 1 hour); `limitKey(address: string, now: Date, secret: string): string` (HMAC-SHA256 hex over `address:window`, window = `floor(ms / 900000)`); `findByReference(db, reference): Promise<{ request_hash: string } | null>`; `insertEnquiry(db, row): Promise<"created" | "exists">` (`INSERT … ON CONFLICT(reference) DO NOTHING`, the unique reference makes concurrent duplicates safe); the route `POST` handler and its `reply(status, body, headers)` with `Cache-Control: no-store`.
- Table `rf_enquiries`: `id INTEGER PRIMARY KEY, reference TEXT UNIQUE NOT NULL, request_hash TEXT NOT NULL, kind, name, email, phone, company, message, enquiry_type, state, project_type, project_location, estimated_requirements TEXT NOT NULL DEFAULT '', consent_at TEXT NOT NULL, consent_text TEXT NOT NULL, products TEXT NOT NULL DEFAULT '[]', status TEXT NOT NULL DEFAULT 'new', internal_notes TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL`, plus the twelve delivery columns (status default `pending`, attempts default 0). `rf_enquiry_limits(key TEXT PRIMARY KEY, count INTEGER NOT NULL, updated_at TEXT NOT NULL)`.

- [ ] **Step 1: Write the failing HTTP tests** (port of `tests/enquiries.test.ts` and `enquiry-http.test.mjs`). Requests carry `Origin: base`. In dev every request shares the `shared` rate bucket, so the test that exhausts it runs last and every test removes its rows and the limit rows in `finally`. Rows are read back with a `sqlLocal(sql)` helper added to `helpers.mjs` (`execFileSync` of `wrangler d1 execute DB --local --json`, as the spike's `studio.test.mjs` does).
  - a contact saves, answers 201 `{reference}`; row has `status 'new'`, email and sheet delivery `pending`, consent text equal to `ENQUIRY_CONSENT`.
  - a quote with one published product slug saves with `products` JSON holding the server's title and slug.
  - the same body again → 200 same reference, still one row; two sent at once → one 201 and one 200, one row; same reference with a changed field → 409.
  - quote with an unpublished product, a missing slug, and (admin cookie sent) an unpublished product → 400 "A selected product is no longer available. Please update your quote list.", zero rows.
  - 400 for each invalid case sampled from Task 1; honeypot `website: "spam"` → 400; body of 16385 bytes → 413; `Content-Type: text/plain` → 415; `Origin: https://evil.test` and missing Origin → 403.
  - after five accepted-or-invalid requests from one bucket the sixth is 429 with `Retry-After: 900`; a repeat of an already saved reference still answers 200 while limited.
  - GET → 405.
  Reset `rf_enquiries` and `rf_enquiry_limits` rows created by a test in its `finally` (delete by reference prefix / all limit rows).
- [ ] **Step 2: Run** `node --test --test-force-exit --test-concurrency=1 tests/enquiry-api.test.mjs`. Expected: FAIL (404 from the missing route).
- [ ] **Step 3: Implement** `enquiry-store.ts` and the route. Order inside the handler exactly as `submitEnquiry` (origin → content type → body → validate (invalid input reserves a slot) → existing reference check (repeat answers 200/409 without using a slot) → reserve slot (429) → resolve products (400) → insert → 201). Catch-all returns 503 "Your enquiry could not be saved. Please retry with the same form." Limit secret: `env.ENQUIRY_LIMIT_SECRET`, else the public URL, else the fixed string `"dev"`. Read vars from `import { env } from "cloudflare:workers"`.
- [ ] **Step 4: Run** the file until green; run `npx astro check`.
- [ ] **Step 5: Commit** `astro: enquiry submit route and storage`.

### Task 3: Quote list identity and form drafts in the shell

**Files:**
- Modify: `astro/src/lib/links.ts` (`QuoteItem`, `parseQuoteItems`), `astro/src/components/shared/site-shell.tsx`, `astro/src/components/product/ProductPage.tsx` (add by slug)
- Test: `astro/tests/quote-list.test.mjs` (unit tests importing `lib/links.ts`), extend `astro/tests/shell.test.mjs` if its assertions use `id`

**Interfaces:**
- Produces: `QuoteItem = { id: string; title: string; slug: string; image: string }` where `id` is always a string (legacy numbers become strings) and identity/dedupe is by `slug`; `EnquiryDraft = { fields?: Record<string, string> & { consent?: boolean }; attempt?: { fingerprint: string; reference: string } }` exported from `components/shared/site-shell.tsx`; `useQuote()` gains `drafts: Record<"contact" | "quote", EnquiryDraft>` and `setDraft(kind, draft)`; drafts persist in `sessionStorage` key `roofseal-enquiry-drafts` (read after mount, like the quote items).

- [ ] **Step 1: Write the failing tests:** `parseQuoteItems` accepts `{id: 12, title, slug, image}` (legacy) and returns `id: "12"`; two items with the same slug in any id form collapse to one; invalid slug/image still dropped; 100-item cap kept. (Browser behaviour of drafts is checked in Task 5.)
- [ ] **Step 2: Run** the file. Expected: FAIL (numeric id dropped).
- [ ] **Step 3: Implement:** relax the id guard to `string | number`, map to string, dedupe by slug; `addQuote` dedupes by slug; add `drafts`/`setDraft` to the context with the `sessionStorage` read/write (wrapped in try/catch like `localStorage`).
- [ ] **Step 4: Run** the new file and `tests/shell.test.mjs`; `npx astro check`.
- [ ] **Step 5: Commit** `astro: quote list by slug and form drafts in session storage`.

### Task 4: Contact and quote copy collection

**Files:**
- Modify: `astro/seed/seed.json` (add `page_contact`), `astro/scripts/seed-content.mjs` (add to the pages list), `astro/tests/schema.test.mjs`, `astro/tests/seed.test.mjs`
- Create: `astro/src/content/contact-defaults.json`, `astro/src/content/enquiry-page.ts`

**Interfaces:**
- Produces: collection `page_contact`, one entry slug `contact`, no `title` field (as `page_about`), fields: `seo_title, seo_description, quote_seo_title, quote_seo_description, banner_title, contact_eyebrow, contact_heading, contact_intro, contact_form_title, details_heading, hours_heading, map_label, quote_eyebrow, quote_heading, quote_intro, quote_products_title, quote_empty_text, quote_help_heading, quote_form_title, quote_form_blocked_text, success_title, contact_success_text, quote_success_text`; `loadEnquiryPage(kind: "contact" | "quote")` → `{ content, edit, seo }` using `loadEntry("page_contact", "contact", defaults)`.
- Defaults are the current literal strings of `EnquiryPage.tsx` (e.g. `contact_heading` "Talk to Our Team.", `quote_heading` "Let’s Build Your Next Project.", `quote_empty_text` "Your quote list is empty. Browse our products to add items for a quotation.", `quote_form_blocked_text` "Add a product to your quote list to complete your quotation request."), `seo_title` "Contact Us", `quote_seo_title` "Quote List".

- [ ] **Step 1: Write the failing tests:** schema test lists `page_contact` with those fields (`seo_title` string, others string/text as in `page_about`); seed test: running the seed script twice leaves one `contact` entry, published, with the default `contact_heading`.
- [ ] **Step 2: Run** both files after resetting local state (stop preview, `rm -rf astro/.wrangler`, restart, run the seed script). Expected: FAIL.
- [ ] **Step 3: Implement** collection, defaults, seed entry, loader.
- [ ] **Step 4: Run** the two test files and the full schema/seed tests. Expected: PASS.
- [ ] **Step 5: Commit** `astro: contact and quote copy collection`.

### Task 5: Contact Us and Quote List pages

**Files:**
- Create: `astro/src/components/enquiry/{EnquiryForm,EnquiryPage,EnquiryRoot}.tsx`, `astro/src/components/enquiry/enquiry.module.css` (copy from the live file), `astro/src/pages/contact-us.astro`, `astro/src/pages/quote-list.astro`
- Modify: `astro/src/layouts/Base.astro` styles only if the `.enquiry-*` global classes (form, error, honeypot, consent, success) are not already in the copied global stylesheet; `astro/tests/routes.test.mjs` (drop the `later` skip)
- Test: `astro/tests/enquiry-pages.test.mjs`

**Interfaces:**
- Consumes: `loadEnquiryPage`, `useQuote()` (items, ready, removeQuote, clearQuote, drafts, setDraft), `ENQUIRY_*` from `lib/enquiry.ts`, `site.settings` (address, email, phone_office, phone_mobile, hours), `Heading`/`Plain`/`Copy` from `components/shared/Text.tsx`.
- Produces: `EnquiryRoot({ site, pathname, kind, page })`; the form posts `{kind, productSlugs, …fields, consent, website, reference}` to `/api/submit-enquiry`.

- [ ] **Step 1: Write the failing tests:**
  - `/contact-us` and `/quote-list` have equal `mainText` and `titleOf` to live (`helpers.mjs`); contact page has the banner, details block with the site-settings address, email, both `tel:` links and hours, the form with the four contact fields, the select with the four enquiry types, the consent sentence, a honeypot input, and the map `iframe`.
  - quote page (server render, empty list) shows the empty-list text, "Browse Products" link to `/metal-roof-system`, the "Loading your selected products…" state, and no `<form`.
  - editing `page_contact.contact_heading` changes `/contact-us`; clearing it falls back to the default; a value with `<b>` and `&` shows as written; editing `quote_seo_title` changes only the quote page title.
  - in the browser pane (manual step, recorded in the ledger): quote list holding a product → form shows, submit → success panel with reference, list cleared; a typed-in draft survives navigating to `/about` and back and is empty after success; the legacy list `[{"id":5,"title":"X","slug":"<real slug>","image":""}]` set in `localStorage["roofseal-quote"]` shows one item and submits.
- [ ] **Step 2: Run** the file. Expected: FAIL (404).
- [ ] **Step 3: Implement** by porting the three live components (Next `Link` → `<a>`, `productIds` → `productSlugs`, hard-coded strings → page content, hard-coded details → site settings) and the two `.astro` pages (`Base` first, `client:load`, title from `seo`). Remove `later` in `routes.test.mjs`.
- [ ] **Step 4: Run** the file, then the full suite once (`npm test --prefix astro`); compare 375 and 1920 px layout against live in the browser pane (heights and element tops, as in earlier stages); `npx astro check`.
- [ ] **Step 5: Commit** `astro: contact and quote pages`.

### Task 6: Admin-only enquiries screen

**Files:**
- Create: `astro/src/lib/admin-guard.ts`, `astro/src/pages/studio/enquiries/index.astro`, `astro/src/pages/studio/enquiries/[id].astro`
- Test: `astro/tests/studio-enquiries.test.mjs`

**Interfaces:**
- Produces: `requireAdmin(Astro): Response | null` (403 `"Forbidden"` with `Cache-Control: no-store` unless `Astro.locals.user?.role >= 50`); `requireSameOrigin(request, url): Response | null` (403 unless `Origin` equals `publicOrigin(...)`; 503 when unconfigured in production); list page: table of the latest 50 (created, kind, name, email, company, status, delivery statuses), filter by `?status=` and `?kind=`, paging by `?page=`; detail page `/studio/enquiries/<id>`: every submitted field read-only (text, escaped), products with links to `/products/<slug>`, delivery fields read-only, a form to set `status` (`new` | `in-progress` | `closed`) and `internal_notes` (max 5000), a delete form with a confirm step. Actions are POSTs handled in the page frontmatter (admin check, then same-origin check, then validation, then a redirect back with 303). Pages send `Cache-Control: no-store` and `<meta name="robots" content="noindex">`; no layout, header or footer of the public site.

- [ ] **Step 1: Write the failing tests** (the editor role is set the way the spike did it: `wrangler d1 execute DB --local` updating the dev user's `role` to 40, restored to 50 in `finally`):
  - visitor: list and detail → 403, body contains no enquiry text; editor: list, detail and each POST → 403 and the row is unchanged afterwards.
  - admin: list is 200 with `no-store` and `noindex`, shows a seeded enquiry (inserted through the public route), filters by status and kind, pages; detail shows all fields, the product link, `pending` delivery states; unknown id → 404.
  - admin POST status `closed` + notes → 303, then the detail shows both; invalid status → 400 and unchanged; notes of 5001 characters → 400.
  - admin POST with `Origin: https://evil.test`, and with no Origin → 403, row unchanged; admin delete (with `Origin: base`) removes the row and the list no longer shows it.
  - an enquiry whose message is `<script>alert(1)</script> & more` renders as `&lt;script&gt;` in list-less detail and contains no `<script>alert`.
  - submitted fields and delivery fields cannot be changed through a POST that includes them (row unchanged).
- [ ] **Step 2: Run** the file. Expected: FAIL (404).
- [ ] **Step 3: Implement** the guard and the two pages with parameterised SQL only.
- [ ] **Step 4: Run** the file, then the full suite; `npx astro check`; one browser-pane look at both pages at 1920 px.
- [ ] **Step 5: Commit** `astro: admin-only enquiries screen`.

### Task 7: Gates and route sweep

**Files:**
- Modify: `astro/tests/routes.test.mjs` (add `/contact-us`, `/quote-list` to `fixed` as indexable; assert `/api/submit-enquiry` GET is 405 and `/studio/enquiries` is 403 for a visitor)
- Modify: `astro/tests/client-imports.test.mjs` only if the new components need an extra guard for `cloudflare:workers`

- [ ] **Step 1: Write the failing assertions** in `routes.test.mjs` as above.
- [ ] **Step 2: Run** `routes.test.mjs`. Expected: FAIL until Task 5/6 are in place; if already green, the step is the proof that nothing regressed.
- [ ] **Step 3: Extend** `client-imports.test.mjs` so a component importing `cloudflare:workers` fails the check; fix anything it finds.
- [ ] **Step 4: Run all gates:** `npm test --prefix astro` (fail 0), `npm run typecheck --prefix astro`, `npm run build --prefix astro` (exit 0), root `npm run typecheck` and `npm run lint` (0 errors).
- [ ] **Step 5: Commit** `astro: route sweep for enquiries`.
