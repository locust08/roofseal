# Astro and EmDash spike results

Date: 9 December 2026. Spec: [design](2026-12-09-astro-emdash-design.md). Code: `spikes/emdash/` on branch `spike/astro-emdash`.

**Outcome:** nothing failed. The approved approach (new Astro app reusing the React components) can go ahead, and click-to-edit can be included, with one limit on lists.

Versions that worked: `emdash` 1.7.1, `@emdash-cms/cloudflare` 1.7.1, `astro` 7.4.14, `@astrojs/cloudflare` 14.4.10, `@astrojs/react` 7.1.9, React 19.2.4.

## Results

| Question | Result | Evidence |
| --- | --- | --- |
| React page renders EmDash content on the server | Pass | `content.test.mjs`, local |
| Drafts stay private | Pass | `/notes/secret` is 404 to a visitor, locally and online |
| Visitors get no edit markers | Pass | Test with a forged `emdash-edit-mode` cookie, local |
| Click-to-edit: text inside React | Pass | Edited and published on the page; the public page changed only after Publish |
| Click-to-edit: image | Pass | On-page panel to replace, upload and set alt text |
| Click-to-edit: repeater (list) | Partial | Clicking opens the admin at that field; no editing on the page |
| Own D1 tables beside EmDash | Pass | `rf_` tables survive restarts; the admin is unaffected |
| Enquiries page is admin-only | Pass locally | Visitor and editor (role 40) get 403, admin gets the table. Online: visitor 403; the admin view was not confirmed |
| Passkey setup and sign-in through a proxy | Pass | User signed in again at the proxy address |
| Draft preview through the proxy | Pass, after a fix | See "Things the real build must handle" |
| Image upload reaches R2 | Pass | Uploaded online; the 176,561-byte object is in the spike bucket |
| Origin check through a proxy | Pass | Foreign and `workers.dev` origins get 403 |
| Rate limit through a proxy | Partial | 201 five times, then 429. With the header fallback removed, the limit key is still the visitor's real address, so the proxy signature verifies. A second network was not tried, and the spike proxy is in the same Cloudflare account as its Worker, unlike production |

## Changes to the spec

- Click-to-edit is included for text and images. Lists are edited in the admin.

## Things the real build must handle

- **Empty fields are `null`**, not missing. A default such as `points = []` does not cover them; the first preview of an empty draft returned a 500. Every component that takes CMS content needs to accept `null`.
- **Preview is opt-in per collection:** add `preview` to the collection's `supports`, or no Preview button appears.
- **Image values have no URL.** Build it from `meta.storageKey` (`/_emdash/api/media/file/<key>`).
- **Origin and CSRF checks are ours, for every POST outside `/_emdash`.** EmDash turns off Astro's `checkOrigin` for the whole app, and a signed-in user's cookie is accepted on custom routes. The enquiry route and every state-changing action on the admin enquiries screen (status, notes, delete) need their own check.
- **The public URL must be configured, and its absence must refuse requests.** Set `EMDASH_SITE_URL` to the public address (the spike passes it in the `deploy` script in `spikes/emdash/package.json`). The origin check compares against it, and EmDash also uses it for passkeys. Without it a deployed route answers 503.
- **Pages outside `/_emdash` must refuse access themselves.** EmDash only identifies the user.
- **The Cloudflare adapter adds two bindings** the spec does not name: a `SESSION` KV namespace and Cloudflare Images (`IMAGES`). The new site's resources include both.
- **Changing `database_id` in `wrangler.jsonc` empties local development data**, because local D1 is keyed by it.
- Worker upload size was 5,287 KiB compressed for a nearly empty site. Check it again after the foundation step against the account's Worker size limit.

## Not tested

- Inviting a second editor and creating their passkey.
- Adding fields through the admin (the spike used a seed file).
- A rate-limit check from a second network, and through the real proxy, which sits in a different account from the Worker. Check both with the real enquiry form before cutover.

## Spike resources in Cloudflare (account "Eason CF Main")

Workers `roofseal-spike` and `roofseal-spike-proxy`, D1 `roofseal-spike`, R2 `roofseal-spike-media`, KV `roofseal-spike-session`. They hold test data only. Nothing belonging to the live site was changed.
