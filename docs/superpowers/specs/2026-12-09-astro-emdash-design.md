# Roofseal on Astro and EmDash: design

Date: 9 December 2026. Status: approved by the user, 9 December 2026.

## Intent

Editors need to change the website's content without a developer. Today the CMS (Payload) edits only products, categories, resources, careers and media. Page text and images, portfolio projects, menus and the footer are written in code. We rebuild the site on Astro with EmDash as the CMS, and make that content editable inside the existing, client-approved layouts.

## Goals

- Editors change the text, images and links of every public page, the portfolio, the menus and the footer. This includes page intros, section headings, button labels, the careers page sections, listing-page intros, the insulation information block, enquiry and quote page copy, and fixed pages' SEO titles and descriptions.
- Two things stay in code because the server validates and records them: the consent sentence and the enquiry and project type options.
- Existing products, categories, resources, careers, media and enquiries move across without loss, with the same publication status.
- The new site looks and behaves like the current one at desktop, tablet and mobile widths.
- Every current URL and redirect keeps working.

## Non-goals

- No page builder: editors cannot add, remove or reorder sections, or create new page types. They can add entries to products, categories, resources, careers and projects, and rows to lists.
- No redesign and no new copy.
- No new features. Email and Google Sheets delivery stay disabled, newsletter signup stays a preview, and career applications stay closed.

## Anti-goals

The work has failed if any of these happen, even if the site runs:

- The approved design or animations visibly change.
- An editor (not an admin) can read enquiry personal data.
- The current live site is disturbed before cutover.
- A draft product or resource becomes public.

## Constraints

- Hosting stays on Cloudflare: a new Worker, D1 database and R2 bucket, separate from the current `roofseal` resources.
- EmDash 1.x (pinned), Astro 6 or later, `output: "server"`, `@astrojs/react`.
- The plugin sandbox (`sandboxRunner`, `LOADER` binding) is left out: no marketplace plugins are used.
- Creating Cloudflare resources, deploying, importing into a remote database, switching the domain and pushing each need the user's go-ahead at the time.

EmDash limits that shape the model ([field types](https://docs.emdashcms.com/reference/field-types/)):

- No documented single-page type, one-entry limit or per-collection delete lock.
- Repeater rows cannot contain repeaters, rich text, references or files.
- Roles apply to the whole site, not per collection.
- Login is mainly by passkey. Existing Payload passwords do not carry over.

## Approaches

| Approach | Trade-off | Verdict |
| --- | --- | --- |
| 1. New Astro app, React components reused | Design and motion carry over. Ships more JavaScript than pure Astro needs. | **Chosen by the user** |
| 2. New Astro app, components rewritten as `.astro` | Lighter pages. Much slower, and risks changing a reviewed design. | Rejected |
| 3. Stay on Next.js and Payload, add editable globals | Cheapest. Does not meet the wish to use Astro and EmDash. | Rejected |

## How it is built

### Repository

The new app lives in `astro/` in this repository, with its own `package.json`, on a branch off `codex/payload-cms`. Components and styles are copied into it. The Next.js app is left as it is. BugHerd fixes made during the build go into the live Next.js app first and are then ported; the port list is kept in `docs/bugherd/`.

### Rendering

Each route is an `.astro` page that loads content on the server and renders one React root (shell plus page) with `client:load`. One root is needed because the quote list and notifications use React context shared across header and page.

Replacements for Next.js features:

- `next/link` becomes `<a>`; `next/navigation` becomes the path passed from the server and `window.location`.
- Page changes are full page loads. Contact and quote form drafts, held in memory today, move to `sessionStorage` so they survive.
- `next/font` becomes self-hosted Inter and Plus Jakarta Sans.
- Rich text is converted from Lexical to Portable Text and rendered with `@portabletext/react`.

### Content model

Catalogue content (existing data):

- `products`, `categories`, `resources`, `careers`: current fields carry over. Many-to-many links become reference fields. Gallery images become repeater rows. Resource attachments, which are files, use a `blocks` field.
- The fastener application table stays a `json` field with the current validation, as it is today.
- Category supporting columns (now in `supporting-content.ts`) and product "More Information" copy (now in `ProductInformation.tsx`) become fields on their category or product.

Newly editable content:

- `projects`: title, location, image, division, order.
- One collection per fixed page, each with one entry: home, about, why Roofseal, metal roofing division, doors and frames division, roof covering, metal roof system, contact and quote, BlueScope materials, privacy, terms.
- `page_banners`: banner image, title, intro and SEO fields for listing pages (careers, portfolio, resources, catalogues, blogs).
- Category banner and card images: `site-imagery.ts` overrides the CMS `image` field for eight category cards and supplies banners by title. The migration imports the images the site actually shows, not the unused CMS ones.
- `site_settings` (one entry): contact details, opening hours, social links, WhatsApp number, call-to-action block, newsletter text, copyright and disclaimer. Company copy shared by Home and About lives here once.
- Header and footer navigation use EmDash menus, with nested items for the mega menu.

Rules for fixed layouts:

- Highlighted words in headings are written `*like this*` and rendered as the current emphasis style.
- Lists with a fixed design (for example the three credentials or three ESG panels) have minimum and maximum row counts. ESG bullets are one per line.
- Layout, decorative shapes, UI icons and animation settings stay in code.
- Building diagram: editors change each marker's label, image and link, and which marker opens first. Marker positions stay in code, because they are tied to the artwork.
- A marker whose target is unpublished stays hidden, as today.
- If a page's single entry is missing, the page renders the bundled seed content instead of failing.

### Editing experience

Required: editing in the EmDash admin with drafts, publish, revision history and preview.

Included: click-to-edit on the page for text and images ([spike results](2026-12-09-astro-emdash-spike-results.md)). Lists are edited in the admin.

Accounts: admins and editors are invited again. Passkeys are tied to a domain, so real editor accounts are created on the final domain.

Deleting: editors can move content to the trash, which is reversible. Only admins delete permanently. Today editors cannot delete at all.

### Enquiries

Enquiries are **not** an EmDash collection, because every editor could then read them. They stay in their own D1 tables:

- `POST /api/submit-enquiry` becomes an Astro API route with the same validation, origin check, 16 KiB limit, honeypot, idempotency and five-per-15-minutes limit.
- An admin-only enquiries screen provides what Payload provides today: list, detail, status, internal notes and delete. Submitted data and delivery fields are read-only.
- Delivery columns are kept so delivery can be enabled later.

### Content migration

A repeatable script reads an export of the live D1 database and R2 files and writes to EmDash through its REST API. Running it twice creates no duplicates. It preserves slugs, order, publication status, relationships and alt text, rewrites `/api/media/file/...` links, and prints counts to compare with the source (for example 38 published and 19 draft products). Code-held content is seeded from the current source values.

## Order of work

1. **Spikes** (throwaway): EmDash on Cloudflare with one React page, behind a test proxy; click-to-edit through React; the enquiry route on a custom D1 table; an admin-only screen. Report back before continuing if any fails.
2. Foundation: app, shell, menus, site settings, one page end to end.
3. Catalogue collections, migration script, catalogue routes.
4. Remaining pages and projects.
5. Enquiries.
6. Parity check, then cutover.

## How we know it works

- The current HTTP tests that accept `CMS_TEST_BASE` pass against the new site, with CMS-specific ones ported.
- Screenshot comparison of every route type at 1920×945, 768×1024 and 375×812.
- All current routes and redirects respond as today: the five in `next.config.ts`, `/resources?type=...`, and `/resources/[slug]` to its canonical blog, PDF or materials URL. Legal drafts and the careers page stay `noindex`.
- For each newly editable item, changing it in the admin changes the page.
- An editor account cannot open enquiries.

## Cutover and rollback

`roofseal.sites.locus-t.com` points at a proxy (`infrastructure/roofseal-proxy/`), which forwards to the current Worker. The proxy stays. Cutover points it at the new Worker, carrying over `ROOFSEAL_PROXY_SECRET`, the signed visitor address and the allowed origins. Because the new Worker sees a `workers.dev` host, the spike tests admin login, passkeys, preview and enquiry origin checks through a proxy.

Steps: agree a short content freeze, rerun the migration, copy enquiries, repoint the proxy. The old Worker, database and bucket stay unchanged. Rollback points the proxy back; enquiries received on the new site are exported first, and content edited there is not copied back.

## Left to the builder

Collection and field names, how page components receive content, how the admin-only screen is built (EmDash plugin page or protected Astro route), and image resizing.
