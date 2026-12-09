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

28 tests failed on the first run. None was dropped. `retired` = checks Payload or Next internals; the behaviour is covered by the test named.

| File | Test | Result | Covered by |
| --- | --- | --- | --- |
| bugherd-21-30 | generated post drafts private in the CMS API | retired | Payload REST API. Draft privacy: `routes.test.mjs`, `parity.test.mjs` |
| bugherd-21-30 | local review pages (`/draft-content/…`) | retired | Live now answers 404 too (`parity.test.mjs`) |
| bugherd-41-42 | About removes the roof-installation layer | retired | Names Next image files. `ported-images.test.mjs` (/about, same bytes) |
| bugherd-47-57 | old materials URLs redirect with 308 | acceptable | 301 is also permanent; `parity.test.mjs` |
| bugherd-47-57 | Insulation uses the four category photos | retired | `ported-images.test.mjs` (/categories/insulation, same bytes) |
| bugherd-58-64 | blog category redirects with 308 | acceptable | As above |
| bugherd-58-64 | main and child pages use their banners | retired | `ported-images.test.mjs` |
| bugherd-58-64 | Gutter cards use four photographs | retired | `ported-images.test.mjs` |
| catalog-feedback | reapproved skylights published | ported | `ported-behaviour.test.mjs` |
| cms (7) | catalogue API; anonymous create; admin layout; drafts private; editor roles | retired | Payload API and admin. Roles: `studio-enquiries.test.mjs`; drafts: `routes.test.mjs` |
| cms | Deck762 page links a real catalogue file | ported | `ported-behaviour.test.mjs` (PDF) |
| cms | resource downloads are local files | ported | `ported-behaviour.test.mjs` (PDF) |
| division-pages | Why Roofseal shows nine benefits | ported | `ported-behaviour.test.mjs` (text equals live) |
| fastener-content | five fastener pages with tables | ported | `ported-behaviour.test.mjs` |
| careers-http | placeholders expandable, applications closed | ported | `ported-behaviour.test.mjs` |
| careers-http | public career API exposes no drafts | retired | Payload API. Draft careers: `parity.test.mjs` |
| drive-updates (6) | removed products absent; drafts flagged; Sealframe PDF; review notes unchanged; draft preview; skylights | ported / retired | Removed and draft products: `parity.test.mjs`. Notes: `ported-behaviour.test.mjs`. PDF: same. Preview: `editing.test.mjs`. API-only parts retired |

## Defect found and fixed

Catalogue and blog list cards loaded the full-size picture (about 2.3 MB on `/catalogues`, live 1.4 MB) because the live site stored resized copies. They now ask for a 640 px WebP through the image service (`astro/src/lib/thumb.ts`), checked by `thumbnails.test.mjs`. Every other compared page serves the same picture bytes as live (`ported-images.test.mjs`).

## Layout (375, 768 and 1920 px; headless Chromium, new site against live)

Method: for each page, scroll height, page width and the box (left, top, width, height) of up to 120 headings, sections, figures, tables, buttons, links and images, compared with a tolerance of 3 px. 25 pages at three widths.

- Same height and same boxes: home, About, Why Roofseal, Doors and Frames, three categories, two products (one a fastener with its table), Resources, the three blog lists, BlueScope materials, both portfolios, Careers, Contact, Quote List, Privacy, Terms.
- Same height (box lists not compared: the live page has no `<main>`): Metal Roofing Division, Roof Covering, Metal Roof System.
- **Defect found and fixed:** `/catalogues` at 768 and 1920 px was 22,056 and 49,709 px tall (live 8,604 and 5,113). The catalogue grid rule lost to the product grid rule because of stylesheet order, so each card was full width. Fixed with a doubled class selector; now the same height and boxes at all three widths (`thumbnails.test.mjs` guards the rule).
- **Ruled acceptable:** the not-found page. Live shows the plain Next.js default ("404 | This page could not be found."); the new site shows its own styled page ("Page not found", "Back to Home"). Cost if wrong: one unstyled default page not copied.

Interactions on the new site, headless: no page error on 24 routes at 1920; add to quote then remove; desktop product menu opens (4 category links); mobile navigation opens.
