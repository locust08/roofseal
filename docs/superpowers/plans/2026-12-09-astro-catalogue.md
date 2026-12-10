# Astro Catalogue and Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Products, categories, resources, careers and their media live in EmDash, moved by a repeatable script, and their pages render from it like the live site.

**Architecture:** New collections and relations in `astro/seed/seed.json`; an export step turns the current database into plain JSON plus files; a migration script writes that into EmDash through its REST API; each route loads view models on the server and renders the copied React components, as the foundation's About page does.

**Tech Stack:** As the foundation: Astro 7, EmDash 1.7.1, React 19, Tailwind 4, `node:test`. Adds `@portabletext/react`.

**Spec:** `docs/superpowers/specs/2026-12-09-astro-emdash-design.md` (with `2026-12-09-astro-emdash-spike-results.md`).

## Global Constraints

- Branch `astro-site`. Local commits only, no push.
- Local only: no Cloudflare resource is created or changed, nothing is deployed. The single exception is the read-only live export in Task 2, and only with the user's go-ahead.
- Do not change `src/`, the root `wrangler.jsonc`, `infrastructure/` or the live site.
- The export never reads `users`, `users_sessions`, `enquiries`, `enquiries_products` or `enquiry_limits`. Exported data stays under `.data/` (git-ignored).
- A draft product, category, resource or career never reaches a visitor, in any list, link or page.
- Migration preserves slugs, order, publication status, relationships and alt text. Running it twice creates no duplicates and overwrites nothing.
- The approved design and animations do not visibly change. No new copy.
- Highlighted words are written `*like this*`; bold `**like this**` (existing `inline()`).
- `editorial_notes` and `source_url` are never passed to a page component.
- Every page imports `Base` before any component, so global styles load first.
- After changing `seed/seed.json`, delete `astro/.wrangler` and restart the dev server.

## Review Focus

- A published page linking to a draft (related product, category list, resource's products) shows nothing for it (Tasks 4, 5, 6).
- Running the migration again after an editor changed or unpublished something keeps their version (Tasks 2, 3).
- A category with more products than one page of references lists all of them (Task 5).
- A product with no image, no category, an empty gallery or a broken application table still renders (Task 4).
- Rich text the converter does not understand stops the migration and names the record; no text is silently dropped (Task 3).

## Rulings made while planning

- Create-only migration. Cutover imports into a fresh database, so no update mode is needed.
- Images are served as uploaded. The current `card`/`large` resizes are not rebuilt.
- Old `/api/media/file/<name>` addresses, including resized names, become EmDash redirects.
- Quote-list item ids become strings; saved lists from the old site are matched by slug in the enquiries stage.
- `/roof-covering`, `/metal-roof-system` and the BlueScope page are fixed pages and belong to the next stage. `/draft-content` is a development-only review page and is not ported.
- Careers, resource and blog listing intros stay in code until `page_banners` in the next stage.

---

### Task 1: Catalogue schema

**Files:**
- Modify: `astro/seed/seed.json`, `astro/astro.config.mjs`
- Create: `astro/src/plugins/validate-application.ts`, `astro/src/lib/application.ts` (copy of `src/cms/product-application.ts`)
- Test: `astro/tests/schema.test.mjs`

**Interfaces:**
- Produces: collections `categories`, `products`, `resources`, `careers` (each with `supports: ["drafts","revisions","preview"]`; only `title` required); relations and reference fields:

| Relation | Parent | Child | Fields |
| --- | --- | --- | --- |
| `category_tree` | categories | categories | `categories.parent` (child side) |
| `category_products` | categories | products | `products.categories` (child side), `categories.products` (parent side) |
| `related_products` | products | products | `products.related` (parent side) |
| `resource_products` | resources | products | `resources.products` (parent side) |

Fields:

- `categories`: `title`, `division` (`metal`,`doors`), `display_order`, `heading`, `description`, `card_image`, `banner_image`, `faqs` (question, answer, group `metal`/`shingles`), `info_columns` (heading, body, bullets, contact_after), `info_image`, `seo_title`, `seo_description`, `editorial_notes`, `source_url`. URL pattern `/categories/{slug}`.
- `products`: `title`, `sku`, `display_order`, `description`, `features` (text), `card_image`, `gallery` (image), `catalogue` (file), `specifications` (label, value), `application` (json), `more_title`, `more_body`, `more_contact_after`, `seo_title`, `seo_description`, `editorial_notes`, `source_url`. URL pattern `/products/{slug}`.
- `resources`: `title`, `type` (`catalogue`,`material`,`article`,`gallery`), `post_category` (`article`,`news`,`event`), `excerpt`, `content` (portableText), `file` (file), `cover_image`, `images` (image), `attachments` (blocks, block type `attachment` with one `file` field), `materials` (name, coating_mass, warranty), `seo_title`, `seo_description`, `editorial_notes`, `source_url`.
- `careers`: `title`, `is_placeholder`, `department`, `location`, `employment_type` (`full-time`,`part-time`,`contract`,`internship`), `summary`, `description`, `responsibilities`, `requirements`, `display_order`, `editorial_notes`.

`body` fields hold blank-line paragraphs; `bullets` holds one bullet per line.

- [ ] **Step 1: Write failing tests** (through the API, cleaning up what they create)

```js
test('a product links to categories and is listed from the category end')   // create category + product with references.categories, publish both; GET category references 'products' has the product
test('an invalid application table is refused')                              // application: {columns: []} -> 400; message mentions "application"
test('a valid application table and an empty one are accepted')
test('all four collections keep drafts private')                              // anonymous GET /_emdash/api/content/<c> is 401
```

- [ ] **Step 2: Run** `npm test --prefix astro` — expected: the new tests fail with unknown collection.
- [ ] **Step 3: Implement** the seed entries and `validateApplication(): ResolvedPlugin`, a native plugin whose `content:beforeSave` hook throws for `products.application` values that are not null and fail `parseProductApplication`. No sandbox.
- [ ] **Step 4: Run** the suite — expected: all pass.
- [ ] **Step 5: Commit** `astro: catalogue collections`

### Task 2: Export, and migrate media, categories and products

**Files:**
- Create: `astro/scripts/export-source.mjs`, `astro/scripts/migrate.mjs`, `astro/scripts/lib/api.mjs`, `astro/src/content/catalogue-code-content.json`
- Test: `astro/tests/migration.test.mjs`

**Interfaces:**
- Produces: `node scripts/export-source.mjs --local ../.data/roofseal.db` or `--live`, writing `.data/migration-source/content.json` (`{ [table]: rows[] }`) and `.data/migration-source/media/<filename>`.
  `--local` copies files from `.data/media`. `--live` runs only `SELECT` statements (`wrangler d1 execute roofseal-preview-cms --remote --json`, never `d1 export`, which blocks the live database) and downloads files over public HTTP.
- Produces: `BASE=http://localhost:4322 node scripts/migrate.mjs` (local hosts only), printing a count table and exiting non-zero on any mismatch.
- `catalogue-code-content.json`: `{ categoryInfo: {slug: {columns, image?}}, categoryCards: {slug: path}, banners: {categoryName: path}, productMore: {slug: {title, body, contact_after}} }`, generated from `supporting-content.ts`, `InsulationInformation.tsx`, `site-imagery.ts` and `ProductInformation.tsx`, not retyped.

- [ ] **Step 1: Export** with `--local`. If the user allows it, use `--live` instead. Expected: `content.json` and every media filename (and its `card`/`large` variants) present; no excluded table in the JSON.
- [ ] **Step 2: Write failing tests** (run the script in `before`)

```js
test('products keep slug, order and status')          // per _status counts equal the source
test('category tree, categories and related products match the source')
test('gallery order and alt text are preserved')       // compare one product with the largest gallery
test('category cards use the images the site shows')   // the eight overridden slugs
test('old media addresses redirect to the same file')  // original and resized name -> 301, then 200 with the same byte length for the original
test('a second run changes nothing and keeps an edit') // edit a title, rerun, title kept; entry, media and redirect counts unchanged
```

- [ ] **Step 3: Run** — expected: fail, script missing.
- [ ] **Step 4: Implement.** Order: media (all rows), categories, category parents, products with references, related products, redirects. Look up by slug before creating; publish only `_status = published`; send `publishedAt` from `created_at`.
- [ ] **Step 5: Run** the suite — expected: all pass.
- [ ] **Step 6: Commit** `astro: migrate media, categories and products`

### Task 3: Migrate resources and careers

**Files:**
- Create: `astro/scripts/lib/lexical.mjs`
- Modify: `astro/scripts/migrate.mjs`
- Test: `astro/tests/migration.test.mjs`, `astro/tests/lexical.test.mjs`

**Interfaces:**
- Produces: `toPortableText(content: object | null, record: string): PortableTextBlock[]`, handling paragraph, heading h1–h6, bullet and numbered lists, links, and bold/italic/underline text. Any other node type throws an `Error` naming `record` and the type.

- [ ] **Step 1: Write failing tests**

```js
test('headings and paragraphs keep their text and level')
test('bold, links and lists convert')
test('an unknown node stops with the record name')   // {type:'table'} -> /resources\/x.*table/
test('resources and careers keep status, type, category and files')  // counts per (type, status) equal the source
test('the converted article text equals the source text')           // every resource with content
test('attachments, images, materials and product links keep their order')
```

- [ ] **Step 2: Run** — expected: fail.
- [ ] **Step 3: Implement** and add both collections and their redirects to the script's count table.
- [ ] **Step 4: Run** the suite — expected: all pass; from the local export the table reads products 38/19, categories 17/1, resources 40/5, careers 3 published.
- [ ] **Step 5: Commit** `astro: migrate resources and careers`

### Task 4: Product page

**Files:**
- Create: `astro/src/content/catalogue.ts`, `astro/src/pages/products/[slug].astro`, `astro/src/components/product/{ProductPage,ProductInformation,ProductRoot}.tsx` and their CSS
- Modify: `astro/src/lib/links.ts`, `astro/src/components/shared/{enquiry-context,ui,Text}.tsx`
- Test: `astro/tests/product.test.mjs`

**Interfaces:**
- Produces: `QuoteItem = { id: string; title: string; slug: string; image: string }`;
  `ProductCardView = QuoteItem & { href: string; category: string }`;
  `loadProduct(slug): Promise<{ view: ProductView; related: ProductCardView[]; seo; edit } | null>` — related: published only, at most 4, by `display_order`;
  `ProductView` as in `src/cms/view-models.ts` with string `id` and `more: { title, body, contactAfter } | null`.

- [ ] **Step 1: Write failing tests**

```js
test('a published product reads the same as the live page')   // visible <main> text, two products: one with an application table, one with More Information
test('a draft product is 404, and its preview link shows it')
test('a draft related product is not listed')
test('a product with no image, category, gallery or valid table still renders')
test('an editor sees stored strings on title, description and More Information')  // no markup inside data-emdash-ref text
```

Port the assertions of `tests/fastener-content.test.mjs` into this file.

- [ ] **Step 2: Run** — expected: fail with 404.
- [ ] **Step 3: Implement**, copying the current components and replacing `next/link` with `<a>`.
- [ ] **Step 4: Run** the suite — expected: all pass.
- [ ] **Step 5: Commit** `astro: product page`

### Task 5: Category pages

**Files:**
- Create: `astro/src/pages/categories/[slug].astro`, `astro/src/components/catalog/{CategoryPage,catalog-grids,CategoryInformation,CategoryRoot}.tsx` and CSS
- Modify: `astro/src/content/catalogue.ts`, `astro/src/components/shared/ui.tsx` (add `Banner`, `Cta`, `CategoryCard`; the call-to-action copy joins `site_settings`)
- Test: `astro/tests/category.test.mjs`

**Interfaces:**
- Consumes: `ProductCardView` (Task 4).
- Produces: `loadCategory(slug): Promise<{ view: CategoryView; children: CategoryView[]; products: ProductCardView[]; seo; edit } | null>`, reading every page of references.

- [ ] **Step 1: Write failing tests**

```js
test('every published category reads the same as the live page')
test('a draft category is 404; draft products and subcategories are not listed')
test('a category lists more products than one reference page')   // create 30 temporary products, expect all 30, delete them
test('supporting columns come from the CMS')                      // change a heading, page changes, restore
```

Port the assertions of `tests/catalog-feedback.test.mjs` for categories into this file.

- [ ] **Step 2: Run** — expected: fail.
- [ ] **Step 3: Implement.** The insulation page shows no products, as today. Heading styles that target `span` also target `em`.
- [ ] **Step 4: Run** the suite, then compare one category of each layout in the browser at 1920×945, 768×1024 and 375×812.
- [ ] **Step 5: Commit** `astro: category pages`

### Task 6: Resource, catalogue and blog pages

**Files:**
- Create: `astro/src/content/resources.ts`, pages `resources/index.astro`, `resources/[slug].astro`, `catalogues.astro`, `blogs/index.astro`, `blogs/[slug].astro`, `blogs/{articles,news,events}.astro`, components under `astro/src/components/resources/`
- Modify: `astro/astro.config.mjs` (redirects), `astro/package.json`
- Test: `astro/tests/resources.test.mjs`

**Interfaces:**
- Produces: `loadResources(type?, postCategory?): Promise<ResourceView[]>` (published, no galleries, by title; a missing post category counts as `article`);
  `loadResource(slug): Promise<ResourceView | null>`; `resourceHref(resource): string` as in `src/lib/resource-links.ts`.

- [ ] **Step 1: Write failing tests**

```js
test('listing pages read the same as the live pages')                 // /resources, /catalogues, /blogs and the three categories
test('current redirects still work')                                   // /materials, /bluescope-materials, /articles, /news, /events, /resources?type=catalogue|material|article, /resources/<slug> to its canonical address
test('galleries, catalogues without a file and drafts are 404')
test('a blog post renders its headings and paragraphs, with canonical addresses on category pages')
```

- [ ] **Step 2: Run** — expected: fail.
- [ ] **Step 3: Implement**, rendering rich text with `@portabletext/react` using the current styles. The five `next.config.ts` redirects are permanent.
- [ ] **Step 4: Run** the suite — expected: all pass.
- [ ] **Step 5: Commit** `astro: resource, catalogue and blog pages`

### Task 7: Careers page, and a check of every catalogue route

**Files:**
- Create: `astro/src/pages/career.astro`, `astro/src/components/career/CareerPage.tsx` and CSS, `astro/src/content/careers.ts`
- Test: `astro/tests/career.test.mjs`, `astro/tests/routes.test.mjs`

- [ ] **Step 1: Write failing tests**

```js
test('careers reads the same as the live page and stays noindex')   // plus the assertions of tests/careers-http.test.mjs; the form stays disabled
test('a draft position is hidden')
test('every published product, category and blog address answers 200 and every draft 404')  // from content.json
```

- [ ] **Step 2: Run** — expected: fail.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test --prefix astro`, `npm run typecheck --prefix astro`, `npm run build --prefix astro`, `npm run typecheck`, `npm run lint` — expected: all succeed.
- [ ] **Step 5: Commit** `astro: careers page and catalogue route check`

If the export was `--local`, text differences against the live site that come from newer live content are listed in the final report, not "fixed" in code.
