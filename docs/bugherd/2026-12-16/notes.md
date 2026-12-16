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
