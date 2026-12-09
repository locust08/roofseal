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
