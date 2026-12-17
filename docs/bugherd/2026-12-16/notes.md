# BugHerd run, 16 Dec 2026

| Task | Page | Request | Change |
| --- | --- | --- | --- |
| #121 | /contact-us (opening hours) | update to "8:30 AM - 5:30 PM" | `site_settings.hours` weekday time changed from `8.30AM - 5PM` to `8:30 AM - 5:30 PM`. Contact Us and the footer read the same field. |

Production content script: `astro/scripts/bugherd-121.mjs` (content permission only).

Verification before release:
- `tests/bugherd-121.test.mjs` failed against the live site before the change and passes locally. Typecheck 0 errors.
- Script run twice locally: first run updated the field, second run reported no change.
- Browser at 1920x945: Contact Us shows "8:30 AM – 5:30 PM", footer shows "8:30 AM - 5:30 PM".
- Full suite on a fresh database: 276 of 278. The two failures compare /about and /contact-us with the live site, which still has the old hours until release.

## Task #122 (17 Dec 2026): About team photo

| Task | Page | Request | Change |
| --- | --- | --- | --- |
| #122 | /about (team section) | "change design to like this", with a screenshot and a Drive photo | The layout already matched the screenshot. Only the photo changed: the supplied group photo (1080x834) replaces the old team photo, framed full width from its bottom edge (`.teamPhoto` cover, bottom). Under 1100 px the crop starts 10% from the left so the group stays in view. |

The Drive file is small for a 1920 px screen (stretched about 1.8x). The user chose to use it as it is; a larger original can be swapped in through the CMS later.

Production content script: `astro/scripts/bugherd-122.mjs` (uploads the photo, sets `page_about/about.team_photo`; content permission only). Bundled copy: `public/sites/roofseal/bugherd/about-team.webp`, also the new default in `about-defaults.json`.

Verification before release:
- `tests/bugherd-122.test.mjs` (photo is 1080x834, CSS rule) failed first and passes. `tests/about.test.mjs` fallback test updated to the new default photo. Typecheck 0 errors.
- Script run twice locally: second run reported no change, and the media library holds one copy of the photo.
- Screenshots at 1920x945, 1366x650, 1024x768, 768x1024 and 390x844.
- Full suite on a fresh database: 279 of 281 before the test update. The remaining failure compares /about pictures with the live site, which still has the old photo until release.
