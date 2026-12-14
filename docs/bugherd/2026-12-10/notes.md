# BugHerd, 10 December 2026

All changes are in the Astro site (`astro/`). The old Next.js site is not changed.

| Task | Page | Request | Change |
| --- | --- | --- | --- |
| #95 | `/` hero | Smaller images (700 x 525), flat dots, auto slide | Cards 700 x 525 with a wider offset, two flat dots, one card every 4.8 s with a 0.8 s movement |
| #96 | `/catalogues` | Remove the duplicate catalogue | Unpublished the 2-page Glasswool catalogue; the 4-page one contains it |
| #97 | `/about`, `/` | Replace the ESG section with testimonials, also on the home page | New testimonials section; title and description approved by the user; spelling and grammar slips fixed in the quotes; editable in Site settings |
| #98 | `/` building | Larger artwork, touching header and bottom | Artwork fills the screen height below the header (desktop only) |
| #99, #100 | `/` brands | New Sealframe and Sealdor logos | Supplied files |
| #101 | `/about` | New milestones | Eight milestones; first three photos kept, five images made with AI (Figma, `gpt-image-2.5-flare`) |
| #102, #103 | header, footer | New company logos | Supplied files |
| #104 | footer | "Roofseal Group of Companies", no SSM number | Copyright line changed |
| #105 | `/about` | Replace the right certificate | Supplied file; styling adjusted because the old picture was half of a shared sheet |
| #106 | all pages | Second floating button; three WhatsApp contacts with a preset message | WhatsApp button opens the list; Contact Us button below it; editable in Site settings |
| #107, #108 | `/` | New Doors & Frames images | Hero card and division card (hover shade made from the same photo) |
| #109, #110 | `/categories/skylights`, `/metal-roofing-division` | New Skylights image | Banner and category card |
| #111 | `/portfolio/metal-doors-frames` | Project list from the PDF, four per row | 24 photo cards and a table of 50 other projects replace the previous four |

The BugHerd sidebar is now loaded by the Astro site in production, so feedback can be pinned on the live site.

## Points for the client

- Laurel Residence and Bamboo Hills Residence have the same photo in the PDF.
- The PDF writes "Pulang Pinang"; the site says "Pulau Pinang".
- The project photos are cropped from the PDF page images (about 300 x 175 px), so they are slightly soft. Original photos would be sharper.
- The ESG fields remain in the CMS but are no longer shown.

## Content on an existing site

`astro/scripts/bugherd-2026-12-10.mjs` adds the new fields and applies the content. It was run twice on a local copy; the second run changed nothing. Run it on production after the new code is deployed:

```
cd astro && BASE=https://roofseal.sites.locus-t.com ALLOW_REMOTE=yes EMDASH_TOKEN=... node scripts/bugherd-2026-12-10.mjs
```

The token needs permission to manage the schema, content and media. Back up the production database first.

## Verification (local)

- Type check: 0 errors. Production build and bundle check pass.
- Tests, without the two live-comparison files, on a fresh database: 229 of 232 pass. The three failures compare the home, about and doors-and-frames portfolio pages with the live site, which these tasks change.
- Browser at 1920 x 945 and 390 x 844: no console errors, no broken images, no horizontal scrolling.

## Release

Released 10 December 2026 to https://roofseal.sites.locus-t.com.

- [Pull request 2](https://github.com/locust08/roofseal/pull/2) merged into `master` (`39d915e`).
- Worker version `65603a44-16d8-49bd-8e3d-d3e1fe39fefe`.
- Production database exported first to `.data/backups/pre-bugherd-2026-12-10.sql` (not in Git).
- Content script run on production: 74 projects created, 4 unpublished.
- Checked live: the changed pages, images and counts, at 1920 x 945 and 390 x 844. No console errors, broken images or horizontal scrolling.
- Tasks #95 to #111 set to "ready for review".

## Metal Roof project photos (not a BugHerd task)

Requested in chat: use the photos on https://www.roofseal.com.my/projects/ if they are better.

- Nine projects have a larger version on the old site (570 x 617 or 574 x 318, was 250 x 180). The Tesco photo is cropped so the sign stays in the card.
- Century Logistic, Hitachi Plant and Sales Gallery exist only at 250 x 180 and are unchanged.
- The Metal Doors & Frame photos there are 250 x 180, smaller than the ones from the PDF, so they are unchanged.
- Content script for an existing site: `astro/scripts/roof-photos-2026-12-10.mjs` (run locally; the second run changed nothing).
- Local checks: portfolio, home, seed and BugHerd tests pass (23 of 23).

Code released 10 December 2026; the live content is updated by running the script above.

## Correction: task #109

The Skylights banner was still the old picture after release. The banner is a CMS field (`banner_image`), which overrides the file named in the code, and the first content script changed only the category card. An audit of the live CMS found no other gap.

`astro/scripts/skylights-banner-2026-12-10.mjs` sets the banner (tested locally; the second run changed nothing). The first script now sets it too.

`astro/scripts/skylights-banner-2026-12-10.mjs` was run on production and the live banner was checked.

## Second run: tasks #112-#118

| Task | Page | Change |
| --- | --- | --- |
| #112 | /categories/skylights | No change. Raised before the banner fix went live; the live page shows the client's photo. |
| #113 | / | "Lasting Value" is upright (browser default italic on `<em>` removed). |
| #114 | / | "Projects" is upright. No other page had italic headings (75 checked). |
| #115 | / | House and markers 14% larger inside the same ring, desktop widths above 1100 px only. |
| #116 | all | Floating buttons have a shadow that lifts on hover; the WhatsApp list fades and slides open. |
| #117 | / | Testimonials on white. |
| #118 | /about | Testimonials on white; slanted edge above the footer restored. |

Code only: no CMS content changed, so no sync script is needed.

Verification: user confirmed each task locally at 1920x945. Typecheck 0 errors. Full suite on a fresh
database before release: 227 of 236 passed. The 9 failures came from the test setup, not from #112-#118:

- `banners.test.mjs` compared pages with lists before any test file had loaded that content.
- The migration export still held the duplicate Glasswool catalogue removed by #96.
- `about.test.mjs` seeded with `execFileSync`, so `fetch` reused a closed connection (ECONNRESET).

Fixed afterwards. `scripts/lib/source.mjs` lists entries retired from the live site, and
`categoryCards` now holds the #110 Skylights card. Full suite on a fresh database: 271 of 271.

## Third run: task #119

| Task | Page | Change |
| --- | --- | --- |
| #119 | /contact-us, footer | Title "Roofseal Group of Companies"; Sales Showroom and Head Office / Factory with Waze links, GPS, phones and email; one map per location; Sunday shown as closed, also in the footer. |

Agreed with the user: phone numbers keep the client's `+(6)0` style with even spacing, and "No.24 , Jalan"
is written "No.24, Jalan". The footer's address and phone numbers are unchanged.

Content script for production: `astro/scripts/bugherd-119.mjs` (adds `page_contact.locations`; needs content
and schema permission).

Verification: user confirmed locally. Typecheck 0 errors. Full suite on a fresh database: 272 of 274; the two
failures compare `/about` and `/contact-us` with the live site, which does not have this change yet.

## Fourth run (14 Dec 2026): task #120

| Task | Page | Change |
| --- | --- | --- |
| #120 | /contact-us | The enquiry form stays 110 px below the top while the longer details box scrolls past. Desktop only (wider than 900 px) and screens at least 800 px high, so the form is never cut off. Quote List unchanged (agreed with the user). |

Code only: no CMS change. Measured at 1920x945: form top 110 px while scrolling, then it leaves with the end of the
layout. Static at 1024x768, 768x1024 and 390x844. Typecheck 0 errors; full suite on a fresh database 276 of 276.

## Task #119 revised by the client (14 Dec 2026)

The client edited #119 after release: the four company names are listed once under "Roofseal Group of Companies",
and the Sales Showroom and Head Office / Factory blocks carry no company names. The first release had put
Roofseal Resources above the showroom and the other three above the head office.

Done: one list of four names, plain bold lines, no numbers (user's choice). Content script for production:
`astro/scripts/bugherd-119-companies.mjs` (adds `page_contact.group_companies`, drops the `companies` sub-field
of `page_contact.locations`, rewrites both fields; needs content and schema permission).
Typecheck 0 errors; related tests 35 of 35.

## Task #120 follow-up (14 Dec 2026): sticky on shorter windows

The first release pinned the form only on windows at least 800 px high, so laptop windows of 650-750 px did not
get it. The limit is gone: the form pins 110 px from the top at any width above 900 px and scrolls inside itself
(`max-height: calc(100vh - 130px)`) when the window is shorter than the form.
Measured locally at 1920x945, 1920x800, 1536x730, 1440x780, 1366x650, 1280x720 and 1000x900: pinned at 110 px
in every one. At 1366x650 the Send button is reachable by scrolling the form. Static at 900 px wide and below.
