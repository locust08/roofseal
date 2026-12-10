# Astro Parity and Cutover Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prove the Astro + EmDash site matches the live Next.js + Payload site, prepare it to be deployed, and (with the user's go-ahead at each step) deploy it, import the real content and enquiries, and switch the public domain to it.

**Architecture:** Tasks 1–5 are code, tests and documents inside the repository: they run without asking. Tasks 6–8 touch Cloudflare, the live database or the public domain: each begins with a question to the user and proceeds only on a yes given then (the spec: "Creating Cloudflare resources, deploying, importing into a remote database, switching the domain and pushing each need the user's go-ahead at the time"). The old Worker, database and bucket are never changed.

**Tech Stack:** Astro 7.4.14, EmDash 1.7.1, `@astrojs/cloudflare`, wrangler, node:test, the Browser pane for layout checks.

**Spec:** `docs/superpowers/specs/2026-12-09-astro-emdash-design.md` (sections "How we know it works", "Cutover and rollback", "Enquiries"); `docs/superpowers/specs/2026-12-09-astro-emdash-spike-results.md`. Proxy: `infrastructure/roofseal-proxy/` (README, `worker.ts`). Earlier plans: `docs/superpowers/plans/2026-12-09-astro-*.md`.

## Global Constraints

- The live site (`https://roofseal.sites.locus-t.com`, backend Worker `roofseal`) is not disturbed before cutover. Reads of it are GETs and `SELECT`s only.
- No new features and no design change (spec non-goals). A parity difference is fixed in the new site, or ruled acceptable and listed in the report with its cost.
- An editor (role 40) can never read enquiries; drafts never become public.
- Enquiry personal data is never committed, logged or put in a test fixture: exports go to `.data/` (git-ignored); fixtures are invented.
- Secrets (`ROOFSEAL_PROXY_SECRET`, API tokens, `ENQUIRY_LIMIT_SECRET`) are never written to the repository, the ledger or chat. They are set with `wrangler secret put` by the user or read from the environment.
- Node >= 24; commits end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`; PR bodies end with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
- Tests run against the dev server on port 4322 (`npm test --prefix astro`); redirect long output to a file and read its tail.

## Review Focus

- Every address that answers on the live site answers with the same status class on the new one (200/301/308/404), the five old redirects and `/resources?type=…`, `/resources/<slug>` included; nothing live-404 becomes 200 and nothing live-200 becomes 404 (Task 1).
- A draft product, category, resource or career is a 404 on every route and in every list (Task 1; already tested per collection, re-checked across the whole route inventory).
- Importing enquiries twice creates no duplicate; counts per status and kind match; created times, internal notes and delivery state survive (Task 4).
- The remote scripts refuse to run against a non-local site without an explicit token and flag (Task 4).
- The Worker upload stays under the Cloudflare plan limit and the build fails if it does not (Task 5).
- After the domain switch, an enquiry from the public domain is accepted, one from another origin is refused, and the rate limit sees the visitor's real address, not the proxy's (Tasks 6, 8).
- Rollback: pointing the proxy back to the old Worker restores the old site with no data change (Task 8).

## Rulings made while planning

- **Not built, because the live site has none:** a sitemap, a search page and image resizing (the live site has no `sitemap.xml` or search route, serves images unresized, and `robots.txt` is Cloudflare's managed file at the edge). Parity means the same as live; the report lists them as "not on live, not added".
- **Redirect status:** Next answered the five old addresses with 308; Astro answers 301. Both are permanent; the parity test compares the class (permanent) and the target, not the number.
- **Root HTTP tests** (`tests/*.test.mjs` that take `CMS_TEST_BASE`) were run once against the new site: 12 files, 28 failures, most asserting Payload API shapes, Next-specific markup or source files. Task 2 classifies each failure as a real defect (fixed test-first and ported into `astro/tests`), a Payload/Next-specific check (retired, with the Astro test that covers the same behaviour named), or an acceptable difference (ruled).
- **Layout checks** use the Browser pane (no screenshot library is installed): scroll height and element top/width at 375, 768 and 1920 px, new against live, as in earlier stages. 768 px was owed from earlier stages.
- **Accounts:** passkeys are tied to the domain. Content is imported through a throwaway administrator created on the Worker's `workers.dev` host and its API token; after the import the throwaway account and token are deleted from the new database and the real administrator is created on the final domain (Task 7 verifies the setup page reappears when no user exists; if it does not, stop and ask).
- **Worker size:** a dry-run deploy measured 19,717 KiB uploaded, 5,404 KiB gzip: over the 3 MiB free-plan limit, under the 10 MiB paid limit. The account must be on Workers Paid; Task 5 checks and Task 6 confirms with the user.
- **Proxy:** the proxy's upstream address (`infrastructure/roofseal-proxy/worker.ts` line 3) is the only thing that changes at cutover, plus its `ROOFSEAL_PROXY_SECRET`, which already exists. Redeploying the proxy goes through the Sites source workflow and needs the user (Task 8).

---

### Task 1: Route and status parity against the live site

**Files:**
- Create: `astro/tests/parity.test.mjs`
- Modify: none expected (fix defects it finds in the owning page)

**Interfaces:**
- Consumes: `base`, `live`, `adminCookie`, `listAll` from `tests/helpers.mjs`; migration data in `.data/migration-source/content.json` (as `routes.test.mjs` does).
- Produces: a test that fetches the same address from both sites (`redirect: "manual"`, no cookies) and compares `statusClass` (`2xx`, `permanent`, `temporary`, `404`) plus the redirect target path.

- [ ] **Step 1: Write the failing test.** Inventory (each pair compared; failures are listed together as `path: ours vs live`):
  - the fixed pages: `/`, `/about`, `/why-roofseal`, `/metal-roofing-division`, `/doors-frames-division`, `/roof-covering`, `/metal-roof-system`, `/materials-from-bluescope-malaysia`, `/catalogues`, `/resources`, `/blogs`, `/blogs/articles`, `/blogs/news`, `/blogs/events`, `/portfolio/metal-roof`, `/portfolio/metal-doors-frames`, `/career`, `/contact-us`, `/quote-list`, `/privacy-policy`, `/terms-and-conditions`;
  - the five old redirects and `/resources?type=blog|article|news|event|catalogue|material` (take the live status as the reference);
  - every product, category and resource slug in `content.json`, published and draft alike, under `/products/`, `/categories/`, `/blogs/` (articles), `/resources/`, `/careers/`;
  - unknown addresses: `/nope`, `/products/nope`, `/categories/nope`, `/blogs/nope`, `/portfolio/nope`, `/draft-content/x`, `/api/nope`, `/studio/enquiries` (ours must be 403, live 404: listed as an allowed difference), `/api/submit-enquiry` GET (ours 405, live 405 or 404: allowed difference);
  - every `/api/media/file/<filename>` for the filenames in `content.media`: both sites 200 (ours through the redirect the migration made; follow redirects for this group only).
  Also compare, for the fixed pages, `robots` meta (`noindex` present on the same pages) and the `<title>` after `titleOf`.
- [ ] **Step 2: Run** `node --test --test-force-exit --test-concurrency=1 tests/parity.test.mjs` from `astro/`. Expected: the first run may pass entirely (earlier stages tested most of it) or list real differences; every listed difference is investigated, not edited out of the list.
- [ ] **Step 3: Fix** each real difference in the owning page or redirect (test first where it is a code defect), or rule it acceptable in the ledger as `Ruling:` and add it to the test's `allowed` table with the reason.
- [ ] **Step 4: Run** the file and then `npm test --prefix astro`. Expected: PASS, fail 0.
- [ ] **Step 5: Commit** `astro: route and status parity test`.

### Task 2: Root HTTP tests triaged and the report started

**Files:**
- Create: `docs/superpowers/specs/2026-12-09-astro-parity-report.md`; ported tests in `astro/tests/` as needed (one file per ported root test file, named `ported-<name>.test.mjs`)
- Modify: pages or content only for real defects

**Interfaces:**
- Consumes: the twelve root files `tests/{bugherd-21-30,bugherd-31-40,bugherd-41-42,bugherd-47-57,bugherd-58-64,bugherd-93,catalog-feedback,cms,division-pages,fastener-content,careers-http,drive-updates}.test.mjs` run as `CMS_TEST_BASE=http://localhost:4322 node --test --test-force-exit tests/<file>.test.mjs` from the repository root. Known failing at the planning run: bugherd-21-30 (2: CMS API drafts private; review pages), bugherd-41-42 (About layer), bugherd-47-57 (2: `/materials` redirect status; Insulation photos), bugherd-58-64 (3: blog category redirects; banners; Gutter cards), catalog-feedback (1: reapproved skylights), cms (7), division-pages (1: Why benefits), fastener-content (1), careers-http (2), drive-updates (6).
- Produces: the report's section "Root tests": one row per failing test: file, test name, classification (`defect` | `retired` | `acceptable`), and for `retired` the Astro test that covers the behaviour, for `acceptable` the cost.

- [ ] **Step 1: Run each root file** against the dev server, capturing the failing test names and the first assertion message to the scratchpad (not the repository).
- [ ] **Step 2: Classify** every failing test by reading it and the page it targets. `defect` means the visitor-visible behaviour the test protects is missing or different on the new site (for example wrong photos on a category card, a missing benefit, a redirect to the wrong place). `retired` means it checks Payload's REST API, Next source files or markup that no longer exists; name the Astro test that covers the same behaviour or write one first.
- [ ] **Step 3: For each `defect`:** port the assertion into `astro/tests/ported-<name>.test.mjs` (watch it fail), fix the page or content, watch it pass.
- [ ] **Step 4: Write the report section.** Every failing test has a row; none is silently dropped.
- [ ] **Step 5: Run** `npm test --prefix astro`. Expected: fail 0. **Commit** `astro: root tests ported or retired, parity report`.

### Task 3: Layout parity at 375, 768 and 1920 px

**Files:**
- Modify: the report (section "Layout"); fixes in the owning component or stylesheet
- Test: where a difference has a deterministic cause (markup, attribute, class), a node test in `astro/tests/`

**Interfaces:**
- Consumes: the Browser pane (`resize_window`, `navigate`, `javascript_tool`); the probe used in earlier stages: `JSON.stringify({h: document.documentElement.scrollHeight, t: [...document.querySelectorAll('main h1,main h2,main h3,main section,main article,main figure,main table,main button,main a')].slice(0, 40).map(e => Math.round(e.getBoundingClientRect().left) + ',' + Math.round(e.getBoundingClientRect().top + scrollY) + ':' + Math.round(e.getBoundingClientRect().width) + ':' + Math.round(e.getBoundingClientRect().height))})` run after a 3-second wait on `http://localhost:4322<path>` and `https://roofseal.sites.locus-t.com<path>`.
- Produces: a table in the report: route type, width, ours height, live height, result (`same` | `differs: <what> → fixed | ruled`).

- [ ] **Step 1: Check** one page of every route type at each width: home, about, why, metal-roofing division, doors-frames division, roof-covering, metal-roof-system, a category, a product (with gallery and application table), a fastener product, catalogues, resources list, a blog list, a blog article, a news article, BlueScope materials, both portfolio divisions, careers list, a career detail, contact, quote list (empty and with one item), privacy, terms, 404. Mobile also with the navigation opened.
- [ ] **Step 2: Any difference** (height off by more than 2 px, an element top or width differing, a missing or extra element) is investigated: fix the component (test first when markup-level) or rule it with its cost.
- [ ] **Step 3: Interactions** once each on the new site (they were verified page by page earlier; this is the sweep): mega menu, mobile menu, quote add/remove, card swap, building markers, project carousel, material tabs, read more, enquiry submit.
- [ ] **Step 4: Reset** the viewport (`resize_window` preset desktop). **Run** `npm test --prefix astro`. **Commit** `astro: layout parity report and fixes`.

### Task 4: Remote-capable scripts and the enquiry copy

**Files:**
- Modify: `astro/scripts/lib/api.mjs` (`connect`)
- Create: `astro/scripts/export-enquiries.mjs`, `astro/scripts/import-enquiries.mjs`, `astro/tests/remote-scripts.test.mjs`, `astro/tests/enquiry-import.test.mjs`

**Interfaces:**
- `connect(base?)` keeps today's behaviour for `localhost`/`127.0.0.1`. For any other host it throws unless **both** `EMDASH_TOKEN` (a personal access token, `ec_pat_…`) and `ALLOW_REMOTE=yes` are set; then it sends `Authorization: Bearer <token>` instead of the dev sign-in cookie and still sends `origin` and `X-EmDash-Request`. The token is never printed.
- `export-enquiries.mjs --live` : read-only `SELECT`s via `wrangler d1 execute roofseal-preview-cms --remote --json` (as `export-source.mjs` does) of `enquiries` and `enquiries_products` into `.data/enquiries-export.json`; `--local <db>` reads a local SQLite file for tests. Prints counts only.
- `import-enquiries.mjs --local | --remote [--dry-run]`: builds one SQL file `.data/enquiries-import.sql` of `INSERT OR IGNORE INTO rf_enquiries (…)` statements (all values bound as escaped literals by a tested `sqlLiteral()` helper), one per enquiry, mapping `email_delivery_*` → `email_*`, `sheet_delivery_*` → `sheet_*`, `request_hash`, `consent_*`, `created_at`, `updated_at`, `status`, `internal_notes`, and `products` = JSON `[{"title","slug"}…]` ordered by `_order`; then runs `wrangler d1 execute DB --local|--remote --file`. It first runs the same `CREATE TABLE IF NOT EXISTS` statements as `ensureEnquiryTables` (export them from `lib/enquiry-store.ts` as `ENQUIRY_TABLE_SQL`). `--dry-run` writes the file and prints counts per status and kind without executing. `--remote` requires `ALLOW_REMOTE=yes`.

- [ ] **Step 1: Write the failing tests.** `remote-scripts.test.mjs`: `connect('https://example.test')` throws without token; throws with a token but no `ALLOW_REMOTE`; with both it does not reach the network before the first call (inject `fetch`); the token string never appears in the thrown message. `enquiry-import.test.mjs`: an invented fixture of four enquiries (two contact, two quote, one closed with notes, one with a failed email delivery, products in order, one value containing a quote `'` and a newline) imported twice into the local D1 (`sqlLocal` helper) gives four rows both times; counts per status/kind equal the fixture; `created_at`, `internal_notes`, `email_status`, `email_attempts`, `products` order survive; the apostrophe and newline round-trip; `sqlLiteral` handles `null`, numbers, quotes and unicode. Clean the rows in `finally`.
- [ ] **Step 2: Run** both files. Expected: FAIL (modules missing).
- [ ] **Step 3: Implement** the three scripts and the export of `ENQUIRY_TABLE_SQL`.
- [ ] **Step 4: Run** both files, then `npm test --prefix astro` and `npx astro check`.
- [ ] **Step 5: Commit** `astro: remote-safe scripts and enquiry export and import`.

### Task 5: Deploy configuration, bundle limit and the runbook

**Files:**
- Create: `astro/scripts/check-bundle.mjs`, `astro/DEPLOY.md`, `astro/tests/bundle-check.test.mjs`
- Modify: `astro/package.json` (scripts `check:bundle`, `deploy`), `infrastructure/roofseal-proxy/worker.ts` (read the upstream from `env.UPSTREAM_ORIGIN`, default the current constant) and `tests/domain-proxy.test.ts` (a case for the variable), `astro/wrangler.jsonc` (comments only: where the ids go)

**Interfaces:**
- `check-bundle.mjs [--limit-kib 10240]` runs `wrangler deploy --dry-run --config dist/server/wrangler.json`, parses `gzip: <n> KiB`, prints the size, exits 1 above the limit and prints a warning (not a failure) above 3072 KiB ("needs Workers Paid"). Exports `parseGzipKiB(output: string): number` for the test.
- `DEPLOY.md` is the runbook for Tasks 6–8: resource names (`roofseal-astro` Worker/D1, `roofseal-astro-media` R2, `SESSION` KV, `IMAGES`), every variable and secret with where it comes from (`EMDASH_SITE_URL` = `https://roofseal.sites.locus-t.com`, `ROOFSEAL_PROXY_SECRET` = the value already shared with the proxy, `ENQUIRY_ALLOWED_ORIGINS`, `ENQUIRY_LIMIT_SECRET`, `ENQUIRY_IP_HEADER`), the order of steps, the checks after each, the rollback, and the list of things the user does (passkey registration, `wrangler secret put`, Sites redeploy).

- [ ] **Step 1: Write the failing test** `bundle-check.test.mjs`: `parseGzipKiB("Total Upload: 19717.45 KiB / gzip: 5403.68 KiB")` is `5403.68`; text without the line throws; the CLI exits 1 when the limit is lower than the size (use `--from-output <file>` to avoid a build in the test) and 0 otherwise.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the script, the proxy variable and its test, the runbook; add the npm scripts.
- [ ] **Step 4: Run** the new test, `node --import tsx --test tests/domain-proxy.test.ts` from the root, `npm run build --prefix astro && npm run check:bundle --prefix astro` (expect ~5.4 MiB, pass with the paid-plan warning), `npm test --prefix astro`.
- [ ] **Step 5: Commit** `astro: bundle limit check, deploy runbook, proxy upstream variable`.

### Task 6: First deploy and smoke test (asks the user first)

**Files:** `astro/wrangler.jsonc` (add the real ids), nothing else committed.

- [ ] **Step 1: Ask the user** (AskUserQuestion) for go-ahead to create Cloudflare resources and deploy, naming exactly: Worker `roofseal-astro`, D1 `roofseal-astro`, R2 `roofseal-astro-media`, a KV namespace for `SESSION`, in the account shown by `wrangler whoami`; that the account must be on Workers Paid (gzip 5.4 MiB > 3 MiB); that the old `roofseal` resources are not touched. Stop on anything but a clear yes.
- [ ] **Step 2: Create** the resources with wrangler (`d1 create`, `r2 bucket create`, `kv namespace create`), put the ids into `wrangler.jsonc`, run `npm run build && npm run check:bundle`, `wrangler d1 migrations`/EmDash's own first-run as the runbook says, and deploy with `EMDASH_SITE_URL` set to the final URL. Commit the config (`astro: Cloudflare resource ids`).
- [ ] **Step 3: Smoke test the `workers.dev` address** (GET only): `/` is 200 with bundled content, `/about`, `/contact-us`, `/studio/enquiries` is 403, `/api/submit-enquiry` GET is 405, a POST with a foreign origin is 403 and one with no origin is 403 (the `workers.dev` origin is deliberately not allowed). Record results in the report ("Deploy").
- [ ] **Step 4: Tell the user** the address and what was created, and what remains (Task 7).

### Task 7: Import into the new database (asks the user first)

- [ ] **Step 1: Ask the user** for go-ahead to import the live content and enquiries into the **new** remote database, and to register a throwaway administrator passkey on the `workers.dev` address (the user does the passkey step in the Browser pane or their own browser; then creates a personal access token in the admin and exports it as `EMDASH_TOKEN` in their own shell, never in chat).
- [ ] **Step 2: Export** the live content read-only: `node scripts/export-source.mjs --live` (needs the user's wrangler login) and `node scripts/export-enquiries.mjs --live`; print counts (compare with the live numbers: 38 published and 19 draft products).
- [ ] **Step 3: Seed and migrate** with `ALLOW_REMOTE=yes EMDASH_TOKEN=… BASE=<workers.dev address> node scripts/seed-content.mjs` and `migrate.mjs`; the migration prints counts: they must equal the source counts exactly. Then `import-enquiries.mjs --remote --dry-run`, show the counts, and, on the user's yes, run it for real; run it again and confirm no row was added.
- [ ] **Step 4: Verify on the `workers.dev` address** (read only): product, category and blog counts; `/products/<a draft slug>` is 404; the fixed pages equal live text (`parity`-style comparison with `BASE` set to the Worker); an image and a catalogue PDF load (`/api/media/file/...`).
- [ ] **Step 5: Record** counts and results in the report ("Import"). Do not delete anything yet.

### Task 8: Content freeze, domain switch, rollback readiness (asks the user first)

- [ ] **Step 1: Ask the user** for go-ahead to switch the public domain, stating the freeze (no edits on the old site from now), the re-run of the migration and the enquiry copy, the proxy change (upstream → the new Worker), that the throwaway administrator and token will be deleted and the real administrator created on the final domain, and the rollback (point the proxy back; enquiries received meanwhile are exported first with `export-enquiries.mjs --remote`).
- [ ] **Step 2: Freeze, re-run** `export-source.mjs --live`, `migrate.mjs` (creates only what is missing) and the enquiry import against the new database; compare counts again.
- [ ] **Step 3: Switch:** set `UPSTREAM_ORIGIN` for the proxy (or change line 3), run `node scripts/cloudflare/prepare-domain-proxy.mjs`, and redeploy the proxy through the Sites source workflow with the user (they approve and run what needs their credentials). `ROOFSEAL_PROXY_SECRET` must be set on the new Worker (`wrangler secret put`, by the user).
- [ ] **Step 4: Verify on the public domain:** Task 1's parity test with `ASTRO_BASE` set to the public URL against the old Worker's address as the reference; one enquiry sent from the public domain is stored (then deleted); a foreign-origin POST is 403; two quick enquiries from one network use two of five rate slots, not the shared bucket (the signed address works); the admin sign-in page loads; delete the throwaway administrator and token (`wrangler d1 execute … --command "DELETE FROM …"` as the runbook lists) and have the user create the real administrator and editor accounts on the public domain; confirm an editor cannot open `/studio/enquiries`.
- [ ] **Step 6: Rollback check:** confirm with the user how to point the proxy back, and leave the old Worker, database and bucket untouched. Record everything in the report ("Cutover"), delete `.claude/launch.json`, and tell the user what stays: the old resources, the `roofseal-spike*` resources (delete only when told).
