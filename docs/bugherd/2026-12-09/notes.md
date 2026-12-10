# BugHerd, 9 December 2026

| Task | Page | Request | Change |
| --- | --- | --- | --- |
| #93 | `/` (building diagram) | Show metal roof as the first highlight instead of metal door frame | The diagram now opens on the "Metal Roof System" popup by default (`HomePage.tsx`) |

## Verification (local)

- Before: at 1920×945 the open popup was "Metal Door Frame".
- After: at 1920×945 the open popup is "Metal Roof System", with the matching marker selected and "Learn More" linking to `/metal-roof-system`.
- `tests/bugherd-93.test.mjs` failed before the change and passes after it. The building-marker test in `tests/bugherd-31-40.test.mjs` and `npm run typecheck` pass.
- The full test suite was not run. No CMS or database content changed.

## Release

Deployed `roofseal` Worker version `c5b95d1f-8a71-44a1-b6e3-4a76fedcbfa5`. Code only, no database change. The live homepage on `roofseal.easondev.workers.dev` and `roofseal.sites.locus-t.com` returns the "Metal Roof System" popup; the workers.dev page was also checked in a browser at 1920×945.
