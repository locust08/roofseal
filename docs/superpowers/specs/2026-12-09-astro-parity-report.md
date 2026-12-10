# Astro parity report

Date: 9 December 2026. Branch `astro-site`. Reference: the live site, `https://roofseal.sites.locus-t.com`.

## Routes and status (`astro/tests/parity.test.mjs`)

Every fixed page, old address, unknown address, product, category, resource and media file gives the same kind of answer as live (200, permanent redirect, 404), including every draft. Planned differences:

| Address | Ours | Live | Why |
| --- | --- | --- | --- |
| `/studio/enquiries`, `/studio/enquiries/<id>` | 403 for visitors | 404 | New admin screen. |
| `/api/submit-enquiry` (GET) | 405 | 404 | Route answers only POST. |
| Old catalogue address, e.g. `/resources/catalogue-span` | permanent redirect to the PDF | permanent redirect to the PDF | The PDF's own address differs (EmDash media id). |
| Old redirects (`/materials`, `/articles`, …) | 301 | 308 | Both are permanent. |
| `/careers/<slug>` | 200 for a published position | 404 | EmDash preview address. Shows the careers page, kept out of search. |

## Root tests (the 12 HTTP test files in `tests/`, run against the new site)

26 tests failed on the first run (the planning run's count of 28 counted two test files that failed as a whole). None was dropped. `retired` = checks Payload or Next internals; the behaviour is covered by the test named.

| File | Test | Result | Covered by |
| --- | --- | --- | --- |
| bugherd-21-30 | generated post drafts private in the CMS API | retired | Payload REST API. Draft privacy: `routes.test.mjs`, `parity.test.mjs` |
| bugherd-21-30 | local review pages (`/draft-content/…`) | retired | Live now answers 404 too (`parity.test.mjs`) |
| bugherd-41-42 | About removes the roof-installation layer | retired | Names Next image files. `ported-images.test.mjs` (/about, same bytes) |
| bugherd-47-57 | old materials URLs redirect with 308 | acceptable | 301 is also permanent; `parity.test.mjs` |
| bugherd-47-57 | Insulation uses the four category photos | retired | `ported-images.test.mjs` (/categories/insulation, same bytes) |
| bugherd-58-64 | blog category redirects with 308 | acceptable | As above |
| bugherd-58-64 | main and child pages use their banners | retired | `ported-images.test.mjs`: every category and subcategory page, the division pages, Contact, Home. This found a real defect (Contact showed the wrong 17 MB banner), fixed |
| bugherd-58-64 | Gutter cards use four photographs | retired | `ported-images.test.mjs` |
| catalog-feedback | reapproved skylights published | ported | `ported-behaviour.test.mjs` |
| cms | catalogue API serves published products | retired | Payload REST API. Product pages: `parity.test.mjs`, `migration.test.mjs` |
| cms | anonymous visitors cannot create records | retired | Payload REST API. EmDash admin is closed to visitors: `studio-enquiries.test.mjs`, `app.test.mjs` |
| cms | admin has its own layout | retired | Payload admin |
| cms | Deck762 page uses a real catalogue download | ported | `ported-behaviour.test.mjs` (same PDF bytes as live, every catalogue) |
| cms | drafts private until published | retired | Payload versions. `routes.test.mjs`, `parity.test.mjs` |
| cms | editors cannot create administrators | retired | Payload roles. EmDash roles: `studio-enquiries.test.mjs` (editor refused) |
| cms | resource downloads are local files, materials table | ported | `ported-behaviour.test.mjs` (PDF bytes); materials text equals live in `materials.test.mjs` |
| division-pages | Why Roofseal shows nine benefits | ported | `ported-behaviour.test.mjs` (text equals live) |
| fastener-content | five fastener pages with tables | ported | `ported-behaviour.test.mjs` |
| careers-http | placeholders expandable, applications closed | ported | `ported-behaviour.test.mjs` |
| careers-http | public career API exposes no drafts | retired | Payload REST API. The source has no draft career, so there is nothing further to test |
| drive-updates | removed products unpublished and absent | retired | Payload API part. Routes: `parity.test.mjs` (every product slug, same status as live) |
| drive-updates | missing Drive products stay private drafts | retired | Payload API part. Draft slugs 404: `parity.test.mjs`; notes: `ported-behaviour.test.mjs` |
| drive-updates | Sealframe product and resource use the Drive PDF | ported | `ported-behaviour.test.mjs` (same PDF bytes as live) |
| drive-updates | technical claims unchanged with review notes | ported | `ported-behaviour.test.mjs` (notes equal) |
| drive-updates | draft preview handles pending imagery | retired | Payload preview. EmDash preview: `editing.test.mjs` |
| drive-updates | only the two reapproved skylights restored | ported | `ported-behaviour.test.mjs` |

## Defect found and fixed

Catalogue and blog list cards loaded the full-size picture (about 2.3 MB on `/catalogues`, live 1.4 MB) because the live site stored resized copies. They now ask for a 640 px WebP through the image service (`astro/src/lib/thumb.ts`), checked by `thumbnails.test.mjs`. Every other compared page (about 40, including all category pages, Contact and Home) serves the same picture bytes as live (`ported-images.test.mjs`). Cards show live's 640 px width at the original aspect ratio; live cropped them to 640x480 or 310x310. Boxes match (layout sweep), the crop is done by `object-fit` in both.

Catalogue and blog cards depend on `/_image` working in production. It works in the built Worker run locally (`wrangler dev`, IMAGES binding) and is a smoke check in the runbook before any import.

## Layout (375, 768 and 1920 px; headless Chromium, new site against live)

Method: for each page, scroll height, page width and the box (left, top, width, height) of up to 120 headings, sections, figures, tables, buttons, links and images, compared with a tolerance of 3 px. 25 pages at three widths.

- Same height and same boxes: home, About, Why Roofseal, Doors and Frames, three categories, two products (one a fastener with its table), Resources, the three blog lists, BlueScope materials, both portfolios, Careers, Contact, Quote List, Privacy, Terms.
- Same height (box lists not compared: the live page has no `<main>`): Metal Roofing Division, Roof Covering, Metal Roof System.
- **Defect found and fixed:** `/catalogues` at 768 and 1920 px was 22,056 and 49,709 px tall (live 8,604 and 5,113). The catalogue grid rule lost to the product grid rule because of stylesheet order, so each card was full width. Fixed with a doubled class selector; now the same height and boxes at all three widths (`thumbnails.test.mjs` guards the rule).
- **Ruled acceptable:** the not-found page. Live shows the plain Next.js default ("404 | This page could not be found."); the new site shows its own styled page ("Page not found", "Back to Home"). Cost if wrong: one unstyled default page not copied.

Interactions on the new site, headless: no page error on 24 routes at 1920; add to quote then remove; desktop product menu opens (4 category links); mobile navigation opens.

## Deploy (9 December 2026)

First deploy of Worker `roofseal-astro` to `https://roofseal-astro.easondev.workers.dev` with `EMDASH_SITE_URL` set to that address; D1 database empty, nothing imported. GET and POST checks from outside:

| Check | Result |
| --- | --- |
| `/`, `/about`, `/contact-us` | 200 (bundled seed content) |
| `/studio/enquiries` | 403 |
| `/api/submit-enquiry` GET | 405 |
| `/nope` | 404 |
| POST from `https://evil.test`; POST with no origin | 403; 403 |
| POST from the Worker's own origin, wrong content type | 415 (origin accepted, body refused) |
| `/_image` on a static picture | 200 `image/webp` (the IMAGES binding works) |
| `/_image` on a stored picture | 404: no media imported yet. Repeat after the import (runbook step 4) |

Not set yet: `ENQUIRY_LIMIT_SECRET` and `ROOFSEAL_PROXY_SECRET` (secrets, set by the owner).

## Import (10 December 2026)

Source exported from the live site read-only at 2026-12-10T00:49Z. The owner ran the seed and migration against `https://roofseal-astro.easondev.workers.dev` with their own token.

| Collection | Published (source / new) | Draft (source / new) |
| --- | --- | --- |
| categories | 17 / 17 | 1 / 1 |
| products | 38 / 38 | 19 / 19 |
| resources | 40 / 40 | 5 / 5 |
| careers | 3 / 3 | 0 / 0 |

Media: 224 records, 224 distinct files; redirects for old media addresses: 479. Fixed pages, banners, 16 projects and site settings created.

Checks of the deployed Worker against the live site:

- `parity`, `ported-images`, `ported-behaviour` (without the review-notes test, which needs the local development sign-in) and `thumbnails` tests: 44 pass, 0 fail. This includes every product, category, resource and media address, draft addresses 404, every catalogue PDF byte for byte, and card pictures through `/_image` (200, `image/*`), which settles the open question about thumbnails in production.
- Page text of 28 pages and the header and footer text and links: equal to live.

Enquiries are not imported yet: they move once, after the freeze (runbook step 9).

## Workers for Platforms (10 December 2026)

Site script uploaded to `landing-page-production` and reached through `roofseal-dispatch`. On `https://roofseal-dispatch.easondev.workers.dev`: `/`, `/about`, `/catalogues` 200; `/studio/enquiries` 403; `/nope` 404; the same 44 parity, image, behaviour and thumbnail tests pass, 0 fail. One difference from the standalone Worker: `/_image` on a static file answers 500 (unused by the site).

## Domain switch (10 December 2026)

`roofseal.sites.locus-t.com` now points at the new site: Custom Hostname on `digitalbee.ai` (TLS 1.2, certificate expires 2027-03-10), three validation TXT records added in `locus-t.com` (earlier Sites records kept), CNAME changed from `custom-domains.chatgpt.site` to `fallback.digitalbee.ai`, DNS only. Hostname and certificate Active.

Checks on the domain: pages 200, `/studio/enquiries` 403, `/nope` 404, foreign-origin enquiry POST 403, admin redirects to login. The 44 parity, image, behaviour and thumbnail tests, compared with the old Worker `roofseal.easondev.workers.dev`, pass with 0 fail. A first run made minutes after the change had 5 failures (404 answers while the hostname was still activating); the rerun was clean.

Going back: restore the CNAME to `custom-domains.chatgpt.site`.

The throwaway administrator was removed and the owner registered a new one on the domain.

Not tested in production: a real enquiry submission.
