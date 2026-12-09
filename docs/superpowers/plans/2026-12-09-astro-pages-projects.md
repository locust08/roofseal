# Astro Pages and Projects Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every remaining fixed page except the enquiry pages (home, Why Roofseal, the two divisions, Roof Covering, Metal Roof System, BlueScope materials, privacy, terms, portfolio) and the listing-page intros render from EmDash, look like the live site, and can be edited in the admin and on the page.

**Architecture:** As the About page: one single-entry collection per page, a bundled defaults JSON per page, a `load<Page>()` that fills empty fields from the defaults, one `.astro` route rendering one React root. Projects are a real collection. `page_banners` holds banner and intro text for the listing pages. Code-held content is seeded into a local database by `scripts/seed-content.mjs`.

**Tech Stack:** As the catalogue stage. Adds nothing.

**Spec:** `docs/superpowers/specs/2026-12-09-astro-emdash-design.md`.

## Global Constraints

- Branch `astro-site`. Local commits only, no push.
- Local only: no Cloudflare resource is created or changed, nothing is deployed, no live export. Do not change `src/`, the root `wrangler.jsonc`, `infrastructure/` or the live site.
- The approved design and animations do not visibly change. Layout, decorative shapes, UI icons, animation settings and marker positions stay in code.
- Highlighted words are written `*like this*`; bold `**like this**` (existing `inline()`). ESG-style bullets are one per line.
- A missing or emptied page entry, field or list renders the bundled seed content, never an error or a hole. Lists with a fixed design keep their row counts: fewer rows fill from the defaults, extra rows are ignored.
- A draft project, product or category never reaches a visitor, in any list, link or marker.
- Legal pages and the careers page stay `noindex`.
- Every page imports `Base` before any component, so global styles load first.
- After changing `seed/seed.json`: stop the dev server, delete `astro/.wrangler`, restart, run `node astro/scripts/seed-content.mjs`.
- Test output is large: redirect to a file and grep `^✖|^ℹ (pass|fail)`.

## Review Focus

- Home with 0, 1 or 2 published projects in a division shows no broken carousel (no `NaN`, no empty cards) (Task 7).
- A building marker whose category or product is a draft or missing stays hidden; if the "opens first" marker is hidden, none opens (Task 8).
- A portfolio division with no published projects renders its heading and filters, not a 500; an unknown division is 404 (Task 5).
- A page entry with only some fields filled renders the rest from the defaults (every page task).
- Text with `<`, `&` or an unmatched `*` in any new field shows as written (Task 1 helper reuse; spot-checked in Task 3).

## Rulings made while planning

- Contact and quote page copy belong to the enquiries stage; they depend on the form.
- The BlueScope page keeps taking its text, steel table and tab sections from the migrated `bluescope-materials` resource (editors edit that resource). Only its banner and SEO come from `page_banners`. The three colour-chart images stay in code; their old `/api/media/file/...` addresses are served by the redirects the migration made.
- Legal copy is repeater rows (section title, paragraphs separated by a blank line). The "draft for client review" notice, the contact block and the link between the two pages stay in code until the client approves the text.
- Marker targets are stored as a type (`category` or `product`) and a slug, because reference fields inside repeater rows are not relied on. The page resolves them to published entries.
- Projects are seeded from `projects.ts` (code-held, so no live export). Image resizing, sitemap and search are the parity stage.
- `/draft-content` is a development review page and is not ported.

---

### Task 1: Schema, defaults and seeding

**Files:**
- Modify: `astro/seed/seed.json`, `astro/scripts/seed-content.mjs`
- Create: `astro/src/content/{home,why,doors-frames,metal-roofing,roof-covering,metal-roof-system,privacy,terms,banners}-defaults.json`
- Test: `astro/tests/schema.test.mjs`, `astro/tests/seed.test.mjs`

**Interfaces:**
- Produces collections (all `supports: ["drafts","revisions","preview"]`): single-entry `page_home`, `page_why`, `page_doors_frames`, `page_metal_roofing`, `page_roof_covering`, `page_metal_roof_system`, `page_privacy`, `page_terms`, `page_careers` (slug `careers`), `page_banners`; and multi-entry `projects`. Every page collection has `seo_title`, `seo_description`. Entry slugs: `home`, `why`, `doors-frames`, `metal-roofing`, `roof-covering`, `metal-roof-system`, `privacy`, `terms`.
- `page_banners` has one entry per listing page, slug in `careers | portfolio | resources | catalogues | blogs | articles | news | events | bluescope`; fields `title`, `intro` (text), `image`, `seo_title`, `seo_description`. Defaults file is an object keyed by slug.
- `projects`: `title` (required), `location`, `image`, `division` (select `metal-roof | metal-doors-frames`), `display_order` (number).
- Field names for the page collections follow the live copy, one field per heading, paragraph, image or button label, `snake_case`; list fields: Home `credentials` (3 rows: `image`, `label`), `hero_cards` (2: `label`, `image`), `divisions` (2: `title`, `text`, `image`, `hover_image`), `brands` (4: `title`, `name`, `text`, `image`, `hover_image`), `markers` (11: `key`, `label`, `image`, `target_type`, `target_slug`) plus `first_marker` (text, a marker `key`); Why `benefits` (9: `title`, `text`, `icon`); Metal roofing `intro`; Roof covering `intro`; Metal roof system `intro`, `more_title`, `more_text`, `types_title`, `types` (4 rows: `text`); Doors & Frames `intro`, `categories` (2: `title`, `image`, `href`); Legal `title`, `intro`, `sections` (rows: `title`, `paragraphs`); Careers `intro_heading`, `intro_text`, `culture_heading`, `culture_text`, `benefits` (3 rows: `title`, `text`), `openings_heading`, `empty_title`, `empty_text`, `apply_heading`, `closed_text`.

- [ ] **Step 1: Write the failing tests.** `schema.test.mjs` gains: every collection above exists with drafts+revisions+preview; `projects` requires only `title`; list fields exist as `repeater` with the named subfields. `seed.test.mjs`: after `node scripts/seed-content.mjs`, each single-entry collection has its entry published; `projects` has 12 `metal-roof` and 4 `metal-doors-frames` published, in the order of `projects.ts`; running the script a second time prints only "exists" lines and changes no count; an editor-changed `page_why` title survives a second run.
- [ ] **Step 2: Run them; they fail** (unknown collections).
- [ ] **Step 3: Add the collections to `seed/seed.json`** with labels an editor understands (`"Why Roofseal page"`), highlighted-word hint on heading fields (as About), min/max row counts on fixed lists.
- [ ] **Step 4: Write the nine defaults files** by copying the text out of the live components listed in Tasks 3 to 8, verbatim. Image fields hold bundled `/sites/roofseal/...` paths.
- [ ] **Step 5: Extend `seed-content.mjs`** with `seedPage(collection, slug, defaultsFile, imageFields)` reusing `image()`, and a `projects` seeder reading the 16 rows from `src/components/sites/roofseal/portfolio/projects.ts` (parse the exported array by importing the file with `--experimental-strip-types`, or copy it to `src/content/projects-defaults.json`; choose the second if the import fails).
- [ ] **Step 6: Restart per Global Constraints, run seed, run both test files; they pass.**
- [ ] **Step 7: Commit** `astro: pages and projects schema, defaults, seeding`.

### Task 2: Listing banners

**Files:**
- Create: `astro/src/content/banners.ts`
- Modify: `astro/src/content/careers.ts` (adds `loadCareerPage()`), `astro/src/pages/{career,catalogues,resources/index}.astro`, `astro/src/pages/blogs/{index,articles,news,events}.astro`, the matching components under `astro/src/components/{career,resources}/` and `astro/src/pages/careers/[slug].astro` if it shows the banner
- Test: `astro/tests/banners.test.mjs`

**Interfaces:**
- Produces `loadBanner(slug: BannerSlug): Promise<{ content: { title: string; intro: string; image: string; seo_title: string; seo_description: string }; edit: Record<string, EditAttr> }>`, `BannerSlug` as listed in Task 1. Entry missing → defaults. Consumed by Tasks 5 and 7 for `portfolio` and `bluescope`.

- [ ] **Step 1: Failing tests.** For each of the nine slugs: page `<title>` equals the live page's; visible text of `main` equals the live page's (reuse `visible()` from `about.test.mjs`, move it to `helpers.mjs`); after changing `page_banners/careers` `title` through the API and publishing, `/career` shows the new title and the old one is gone, then restore; with the entry unpublished the page still shows the default. Careers keeps `<meta name="robots" content="noindex`. Careers: editing a benefit's text or the "Available Positions" heading changes `/career`; the form's field labels stay in code.
- [ ] **Step 2: Run; the edit and unpublish tests fail.**
- [ ] **Step 3: Implement `loadBanner`** over `loadEntry`, defaults from `banners-defaults.json[slug]`, image via `mediaSrc`. Pages pass `title`, `intro`, `image` into the existing `Banner` and intro paragraph, and `seo_*` into `Base`. Titles use `Heading`, intros `Plain`, so in-page editing works.
- [ ] **Step 4: Run all tests; they pass.** Compare `/career` and `/resources` at 375 px against live in the browser pane (identical).
- [ ] **Step 5: Commit** `astro: editable listing banners`.

### Task 3: Why Roofseal and Doors & Frames

**Files:**
- Create: `astro/src/content/{why,doors-frames}.ts`, `astro/src/components/why/{WhyPage,WhyRoot,why.module.css}.tsx`, `astro/src/components/divisions/{DoorsFramesPage,DoorsFramesRoot,divisions.module.css}.tsx`, `astro/src/pages/{why-roofseal,doors-frames-division}.astro`
- Test: `astro/tests/why.test.mjs`, `astro/tests/doors-frames.test.mjs`

**Interfaces:**
- Consumes: `loadEntry`, `Banner`, `Breadcrumbs`, `Cta`, `CategoryCard` (shared/ui), `Heading`/`Plain`/`Copy`.
- Produces `loadWhy()`, `loadDoorsFrames()` returning `{ content, edit }` as `loadAbout`. Category cards link to `/categories/<slug>`; a card whose category is a draft or missing is not shown.

- [ ] **Step 1: Failing tests** per page, as About's: title and `visible()` equal live; images come from `/_emdash/api/media/file/`; editing a benefit's text in the API changes the page; a nine-row list cut to 4 rows in the API still shows nine cards (defaults fill); 12 rows shows nine; Doors & Frames with the `fire-rated-doors-supplier-malaysia` category unpublished shows one card.
- [ ] **Step 2: Run; fail (404).**
- [ ] **Step 3: Copy** `WhyRoofsealPage` and `DoorsFramesPage` with their CSS (`next/link` → `<a>`, `next/image` none). Fields go through `Heading`/`Plain`. Benefit icon stays the bundled `/sites/roofseal/why/<icon>.png` named by the row's `icon`.
- [ ] **Step 4: Implement the two loaders**; Doors & Frames checks card targets against the published categories via `loadCategory`-style lookup in `content/catalogue.ts` (add `publishedCategorySlugs(slugs: string[]): Promise<Set<string>>` there).
- [ ] **Step 5: Tests pass; suite green; compare both pages at 1920 and 375 against live.**
- [ ] **Step 6: Commit** `astro: why roofseal and doors and frames pages`.

### Task 4: Metal roofing division, Roof covering, Metal roof system

**Files:**
- Create: `astro/src/content/{metal-roofing,roof-covering,metal-roof-system}.ts`, `astro/src/components/catalog/{DivisionPage,CoveringPage,SystemPage,CatalogPageRoot}.tsx`, `astro/src/pages/{metal-roofing-division,roof-covering,metal-roof-system}.astro`
- Test: `astro/tests/catalog-pages.test.mjs`

**Interfaces:**
- Consumes: `loadCategory`, `references()`, `byOrder`, `categoryHref` from `content/catalogue.ts`; `CategoryGrid`, `ProductGrid` from `catalog/catalog-grids.tsx`; the category FAQs already migrated.
- Produces the three loaders. Division lists the five categories `roof-covering, insulation, gutter-roof-component, skylights, structural` in that order, published only. Roof covering lists published children of `roof-covering`. System lists published products of `metal-deck-roofing-sheets`, all pages of references.

- [ ] **Step 1: Failing tests.** Three pages: 200, title, `visible()` equal to live. Unpublishing `skylights` removes its card from the division page, and restoring brings it back. Unpublishing the `roof-covering` category makes `/roof-covering` 404 (as live) while `/metal-roofing-division` still renders. Changing `page_metal_roof_system.more_text` in the API changes the "More on Metal Roofing Sheets" block. The four profile rows render as a list.
- [ ] **Step 2: Run; fail.**
- [ ] **Step 3: Port** `catalog-pages.tsx` (three components, `RoofingFaq`, `RoofingInformation`) into the new components using the category and product loaders already written; intro paragraphs and the info block come from the page entries; the roof-covering and system intros use the category `description`, as live.
- [ ] **Step 4: Tests pass; suite green; compare the three pages at 1920 and 375 against live; check `/categories/insulation` still links back correctly (breadcrumbs).**
- [ ] **Step 5: Commit** `astro: division, roof covering and metal roof system pages`.

### Task 5: Portfolio and projects

**Files:**
- Create: `astro/src/content/projects.ts`, `astro/src/components/portfolio/{PortfolioPage,PortfolioRoot,portfolio.module.css}.tsx`, `astro/src/pages/portfolio/[division].astro`
- Test: `astro/tests/portfolio.test.mjs`

**Interfaces:**
- Consumes: `loadBanner("portfolio")`, EmDash `getEmDashCollection("projects", { status: "published" })`.
- Produces `loadProjects(): Promise<PortfolioDivision[]>` (`{ slug; title; projects: { title; location; image: string }[] }`), divisions `metal-roof` ("Metal Roof") and `metal-doors-frames` ("Metal Doors & Frame") always both present; projects sorted by `display_order`, then newest first. Used by Task 7.

- [ ] **Step 1: Failing tests.** `/portfolio/metal-roof` and `/portfolio/metal-doors-frames`: title `<Division> Projects | Roofseal`, `visible()` equal to live, 12 and 4 articles. `/portfolio/unknown` is 404. Unpublishing one project removes its card; a new draft project is not shown; with all four doors projects unpublished the page is 200 with heading and both filter links. Changing a project's `display_order` reorders cards.
- [ ] **Step 2: Run; fail.**
- [ ] **Step 3: Implement** `loadProjects` (fixed division list in code; project images via `mediaSrc`) and port `portfolio/[division]/page.tsx` plus CSS. Banner title is `<Division> Projects` from code; intro sentence and heading from `page_banners/portfolio`.
- [ ] **Step 4: Tests pass; suite green; compare at 1920 and 375.**
- [ ] **Step 5: Commit** `astro: projects collection and portfolio pages`.

### Task 6: Privacy and terms

**Files:**
- Create: `astro/src/content/legal.ts`, `astro/src/components/legal/{LegalPage,LegalRoot,legal.module.css}.tsx`, `astro/src/pages/{privacy-policy,terms-and-conditions}.astro`
- Test: `astro/tests/legal.test.mjs`

**Interfaces:**
- Produces `loadLegal(document: "privacy" | "terms")`, returning `{ content: { title, intro, seo_title, seo_description, sections: { title: string; paragraphs: string[] }[] }, edit }`. `paragraphs` splits the stored text on blank lines with `paragraphs()` from `content/format.ts`.

- [ ] **Step 1: Failing tests.** Both pages: `<meta name="robots" content="noindex, nofollow"`, title `Privacy Policy — Draft for Client Review` / the terms equivalent as live, `visible()` equal to live, numbered section headings `1.`…`7.`/`6.`. Editing section 2's text changes the page; a blank-line-separated edit gives two `<p>`; text with `<script>` shows escaped.
- [ ] **Step 2: Run; fail.**
- [ ] **Step 3: Port** `LegalPage`, keep notice, contact block and cross-link in code.
- [ ] **Step 4: Tests pass; suite green; compare at 1920 and 375.**
- [ ] **Step 5: Commit** `astro: privacy and terms pages`.

### Task 7: BlueScope materials

**Files:**
- Create: `astro/src/content/materials.ts`, `astro/src/components/materials/{BluescopeMaterialsPage,MaterialTabs,MaterialsRoot,materials.module.css}.tsx`, `astro/src/pages/materials-from-bluescope-malaysia.astro`
- Test: `astro/tests/materials.test.mjs`

**Interfaces:**
- Consumes: `loadResource("bluescope-materials")` from `content/resources.ts` (Portable Text content, `materials` rows), `RichText` from `components/resources/RichText.tsx`, `loadBanner("bluescope")`.
- Produces `splitMaterialContent(blocks: PortableTextBlock[])` in `materials.ts`: introduction blocks before the first tab heading, and one block list per tab id `colorbond | primamaju | zacs` (heading containing the id, case-insensitive; later blocks belong to the last tab seen). Pure, no EmDash import (so the component can import it).

- [ ] **Step 1: Failing tests.** Unit: `splitMaterialContent` with no matching heading returns all blocks as introduction and three empty tabs; with headings out of order keeps order inside each tab; a heading in the introduction that mentions no tab stays in the introduction. Page: 200, `visible()` equal to live, canonical `/materials-from-bluescope-malaysia`, three `role="tab"` buttons, arrow-key switching works (DOM check in the browser pane), chart images load (HTTP 200 for each, through redirects), draft `bluescope-materials` gives 404, `/materials` and `/bluescope-materials` answer 301 to it.
- [ ] **Step 2: Run; fail.**
- [ ] **Step 3: Port** the page, tabs and `splitMaterialContent` working on Portable Text instead of Lexical.
- [ ] **Step 4: Tests pass; suite green; compare at 1920 and 375.** Add `client-imports` coverage for the new roots (existing test enumerates `components/**/*Root.tsx`).
- [ ] **Step 5: Commit** `astro: bluescope materials page`.

### Task 8: Home page

**Files:**
- Create: `astro/src/content/home.ts`, `astro/src/components/home/{HomePage,HomeRoot,Building,home.module.css}.tsx`, `astro/src/components/home/motion/{CardSwap.tsx,card-swap-geometry.ts}`, `astro/src/pages/index.astro`
- Test: `astro/tests/home.test.mjs`

**Interfaces:**
- Consumes: `loadProjects()` (Task 5), `loadSite()` (company copy and CTA from `site_settings`), `publishedCategorySlugs` (Task 3), `loadProduct`-style lookup for product markers.
- Produces `loadHome(): Promise<{ content; edit; markers: BuildingMarker[]; projects: PortfolioDivision[] }>` where `BuildingMarker = { key: string; label: string; x: number; y: number; href: string; image: string; brand?: "roofseal" | "fixfas" | "sealframe" }`. Positions and brand come from a code table `markerPositions: Record<key, { x; y; brand? }>` (the 11 markers of `building-hotspots.ts`). A marker is returned only if its target is published; `first_marker` not among them → none selected.

- [ ] **Step 1: Failing tests.** `/` is 200 with title as live, `visible()` of `main` equal to live (video and carousel images excluded by the helper), headings in order, two hero cards, three credentials, two divisions, four brands, project tabs `Metal Roof` / `Metal Doors & Frame`, link `View All Metal Roof Projects` → `/portfolio/metal-roof`. Markers: 11 buttons at the live percentages; unpublishing category `fasteners` leaves 10; `first_marker` set to `metal-roof-system` opens that popup on load; set to a hidden marker opens none. Carousel: with 2 published metal-roof projects the grid shows 2 cards and the arrows do nothing harmful (click in the browser pane, no console error); with 0, the section shows heading and tabs only. Editing `brands[0].text` changes the page.
- [ ] **Step 2: Run; fail.**
- [ ] **Step 3: Copy** `HomePage.tsx`, `CardSwap`, geometry and CSS; replace `next/link` with `<a>`, `useQuote().notify` stays (the brands buttons notify). Project cards come from `projects`, not `projects.ts`. Company intro and details come from the `site_settings` fields the About page already uses (`Copy`). The manufacturing video and poster stay bundled.
- [ ] **Step 4: Implement `loadHome` and the marker rules above.** Carousel logic takes `count = min(3, projects.length)` and no-ops on arrows when `projects.length <= 3`.
- [ ] **Step 5: Tests pass; suite green; compare at 1920, 768 and 375 against live, including the hero card swap and the open popup.**
- [ ] **Step 6: Commit** `astro: home page`.

### Task 9: Route sweep

**Files:**
- Modify: `astro/tests/routes.test.mjs`, `astro/tests/client-imports.test.mjs`
- Test: same

- [ ] **Step 1: Extend the route test**: every path in this stage answers 200 (or the live site's redirect), `noindex` only on privacy, terms and career; the five old redirects still answer 301; `/draft-content/x` is 404; `/contact-us` and `/quote-list` are still 404 here (next stage).
- [ ] **Step 2: Run the whole suite, `astro check`, `astro build`, root `npm run typecheck`, `npm run lint`; all exit 0.**
- [ ] **Step 3: Commit** `astro: route sweep for pages and projects`.
