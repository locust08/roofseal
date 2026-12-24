# Deploying Roofseal on Astro and EmDash

The new site is a separate Worker. The current Worker `roofseal`, its D1 database, its R2 bucket and the Sites proxy are not changed until the last step, and the last step can be undone by pointing the proxy back.

Each step that creates, deploys, imports or switches needs the owner's go-ahead at that time. Secrets are typed by the owner with `wrangler secret put`; they are never written to this repository.

## Resources (all new)

| Kind | Name | Notes |
| --- | --- | --- |
| Worker | `roofseal-astro` | `astro/wrangler.jsonc`, built to `astro/dist/server` |
| D1 | `roofseal-astro` | binding `DB`. Holds EmDash content, accounts and `rf_enquiries` |
| R2 | `roofseal-astro-media` | binding `MEDIA` |
| KV | one namespace | binding `SESSION` (added by the Cloudflare adapter) |
| Images | none to create | binding `IMAGES`; serves `/_image` for card pictures |

Adding the ids to `wrangler.jsonc` makes local development use a new, empty database: do it on the deploy checkout, or run the seed and migration again afterwards.

The account must be on Workers Paid: the upload is about 5.4 MiB gzip and the free plan stops at 3 MiB. `npm run check:bundle` prints the size and fails above 10 MiB.

## Created on 9 December 2026 (account Eason CF Main, `e7c515dde995479daacd82ad79dfc3e8`)

| Resource | Id |
| --- | --- |
| Standalone Worker `roofseal-astro` | deleted 10 December 2026 (see Workers for Platforms below) |
| D1 `roofseal-astro` | `df4d0639-ef7b-4721-92b5-b586a89fab05` |
| KV `roofseal-astro-session` | `624dd31244214c89a081b46bbe82c636` |
| R2 `roofseal-astro-media` | (by name) |

The ids are not committed in `wrangler.jsonc`: with a `database_id` there, local development and the test suite would use an empty local database. `scripts/deploy.mjs` holds them.

## Hosting from 10 December 2026: Workers for Platforms

This replaces the plan of switching the ChatGPT Sites proxy; the proxy steps below apply only if that route is used again.

- Site script `roofseal-astro` in dispatch namespace `landing-page-production` (first version `5c36b6e2-ac4a-4972-88bc-e99599a970a3`), same D1, R2 and KV as above.
- Dispatcher `roofseal-dispatch` (`infrastructure/roofseal-dispatch/`), with route `roofseal.sites.locus-t.com/*` on the `digitalbee.ai` zone. The namespace's other dispatcher is not used or changed. Nothing that tidies that namespace may remove `roofseal-astro`.
- DNS: `roofseal.sites.locus-t.com` CNAME to `fallback.digitalbee.ai` (DNS only) in the `locus-t.com` zone, with a Custom Hostname on `digitalbee.ai`. Going back: restore the CNAME to `custom-domains.chatgpt.site`.
- Deploy: `npm run deploy` in `astro/` builds, checks the bundle size and publishes to the namespace (`scripts/deploy.mjs` adds the account and resource ids to the built configuration and passes every variable). Add `-- --dry-run` to check without publishing. `wrangler secret put` cannot reach a namespace script: add secrets with `--secrets-file` (earlier ones are kept).
- Known limit: `/_image` on a static (non-media) file answers 500 inside the namespace. The site resizes only EmDash media pictures, which work. Do not add `astro:assets` images without fixing this.
- The standalone `roofseal-astro` Worker from the first deploy was deleted on 10 December 2026. The only `roofseal-astro` is the script in the namespace; do not deploy without `--dispatch-namespace`.

### Re-creating the administrator

A passkey works only on the address it was registered on. To register a new administrator (this permanently removes sign-in access): delete the rows of `users`, `credentials` and the token tables, **and** the `emdash:setup_complete` option, then open `/_emdash/admin/setup` at once; until you finish, anyone can claim the admin. Leaving the option in place breaks the EmDash 1.7.1 wizard: it starts at the site step and the server answers "Setup has already been completed". Enter the stored site title at that step.

## Variables and secrets

| Name | Where | Value |
| --- | --- | --- |
| `EMDASH_SITE_URL` | `--var` at deploy | `https://roofseal.sites.locus-t.com`. Without it the enquiry route and admin actions answer 503 |
| `ROOFSEAL_PROXY_SECRET` | `wrangler secret put` | The value already shared with the Sites proxy. Lets the site trust the visitor address the proxy signs |
| `ENQUIRY_ALLOWED_ORIGINS` | `--var` (optional) | Extra origins that may post enquiries, comma separated. The public address is always allowed |
| `ENQUIRY_IP_HEADER` | `--var` (optional) | Header holding the visitor address when the proxy signature is absent, for example `cf-connecting-ip` |
| `ENQUIRY_LIMIT_SECRET` | `wrangler secret put` | Any long random value. Hashes visitor addresses in the rate-limit table. If unset, the public URL is used and the hashes are guessable |

## Order

**Historical: the first move, done on 9–10 December 2026. Do not run these steps again.** `npm run deploy` no longer works as written in step 3: it publishes to the live namespace. Rollback now is the DNS change described there.

The passkey is tied to the address in `EMDASH_SITE_URL`, so the first deploy uses the Worker's own `workers.dev` address and the public address is set only at the switch.

1. `npm run build && npm run check:bundle` in `astro/`. Size under the limit.
2. Create the D1 database, R2 bucket and KV namespace. Put their ids in `wrangler.jsonc` (see the comment there; the KV entry is `"kv_namespaces": [{ "binding": "SESSION", "id": "<id>" }]`).
3. `EMDASH_SITE_URL=https://<worker>.workers.dev npm run deploy`. The script stops if the variable is empty. Then `wrangler secret put ENQUIRY_LIMIT_SECRET` (and `ROOFSEAL_PROXY_SECRET` at the switch).
4. Open the `workers.dev` address (GET only): `/` answers 200; `/studio/enquiries` 403; `/api/submit-enquiry` GET 405; a POST from another origin 403; and a card picture, `/_image?href=%2F_emdash%2Fapi%2Fmedia%2Ffile%2F<a stored picture key>&w=640&f=webp`, answers 200 with `image/webp`. If the picture request is not 200, stop: the catalogue covers would be broken.
5. Create a first administrator (passkey) on the `workers.dev` address. In the admin create a personal access token with the administrator scope (the migration writes redirects and content). In your own shell, `export EMDASH_TOKEN` (type it at the prompt or read it from a file; do not put it on a command line).
6. From `astro/`, with `ALLOW_REMOTE=yes BASE=https://<worker>.workers.dev` and the exported token: `node scripts/seed-content.mjs`, then `node scripts/migrate.mjs`. The migration prints counts that must equal the source.
7. Check the new site against the live one: `ASTRO_BASE=https://<worker>.workers.dev node --test tests/parity.test.mjs tests/ported-images.test.mjs tests/ported-behaviour.test.mjs`.
8. **Freeze edits on the old site** (content and enquiries). The migration creates only what is missing and never changes what is there, so content edited on the old site after step 6 is not copied again: re-run step 6 on an empty database if edits were made, or repeat them by hand.
9. Enquiries, once, after the freeze: `node scripts/export-enquiries.mjs --live`, then `ALLOW_REMOTE=yes node scripts/import-enquiries.mjs --remote --dry-run` and compare the counts with the old admin screen, then run it without `--dry-run`. It prints `stored` and `missing` counted in the new database and exits 1 if any enquiry is missing. An enquiry already there is kept as it is (its status and notes are not overwritten), so do not import early and again. Delete `.data/enquiries-export.json` and `.data/enquiries-import.sql` afterwards: they hold personal data.
10. Switch. Redeploy the Worker with the public address: `EMDASH_SITE_URL=https://roofseal.sites.locus-t.com npm run deploy`, then `wrangler secret put ROOFSEAL_PROXY_SECRET` (the value the proxy already has). Check the site-address setting in the admin (Settings) shows the public address. Then set the proxy's `UPSTREAM_ORIGIN` variable (a bare https origin, no path, no trailing slash: anything else makes the whole site answer 503) to the new Worker's address, run `node scripts/cloudflare/prepare-domain-proxy.mjs` from the repository root, and redeploy the proxy through the Sites source workflow (see `infrastructure/roofseal-proxy/README.md`).
11. On the public address, compare against the **old** Worker, not the public address (both would be the new site): `BASELINE=https://roofseal.easondev.workers.dev ASTRO_BASE=https://roofseal.sites.locus-t.com node --test tests/parity.test.mjs tests/ported-images.test.mjs`. Send one enquiry from the public site and delete it in the admin screen; check that a POST with another origin is refused. Do not run the whole suite against the public address after the switch: its live comparisons would compare the site with itself.
12. Remove the throwaway access: in the admin, delete the throwaway administrator (Users) and revoke the token (Settings, API tokens). To be certain, `wrangler d1 execute DB --remote --command "DELETE FROM _emdash_api_tokens"` removes every token. The owner then creates the real administrator and editor accounts on the public address.

## Roll back

Point the proxy's `UPSTREAM_ORIGIN` back to `https://roofseal.easondev.workers.dev` (or remove the variable) and redeploy it. The old Worker, database and bucket were never changed. Enquiries received on the new site meanwhile are in `rf_enquiries`. Save them first to a file in `.data/` (git-ignored; it holds personal data): `wrangler d1 export DB --remote --table rf_enquiries --output ../.data/new-site-enquiries.sql`. There is no automatic way to put them back into the old site: read them from the file or the admin screen.

## What the owner does

- Approves each step above that creates, deploys, imports or switches.
- Registers the passkeys, creates the API token, runs `wrangler login` and `wrangler secret put`.
- Runs the Sites source workflow to redeploy the proxy.

## Not done on purpose

- No sitemap, search page or image resizing beyond the card pictures: the live site has none.
- No change to the old site's data. Email and Google Sheets delivery stay off; career applications stay closed.
- The `roofseal-spike*` resources in the account stay until the owner says to delete them.

## Search (SEO) settings

After the first deploy that has them, turn on the SEO panel for the public collections (once; safe to run again):

```bash
BASE=https://roofseal.sites.locus-t.com ALLOW_REMOTE=yes node scripts/enable-seo.mjs
```

It needs `EMDASH_TOKEN` (administrator scope) in your shell. Each entry then has title, description, social image,
canonical and "hide from search" fields. `/sitemap.xml`, the canonical tags and the structured data are built by the site.

The same script adds the optional blog fields (author, published on, updated on, sources). Nothing shows until they are filled in.

### Old-domain redirects (only when `www.roofseal.com.my` is approved to move)

`scripts/data/old-site-redirects.csv` holds the old addresses that have a matching page here. The SEO lead approves it first.
Old PDFs and unmatched addresses are not in it. With `EMDASH_TOKEN` set as above:

```bash
BASE=https://roofseal.sites.locus-t.com ALLOW_REMOTE=yes node scripts/redirects.mjs import scripts/data/old-site-redirects.csv --dry-run
```

Run it again without `--dry-run` to add the rules. `export` and `export-404` write the current rules and the 404 log to CSV.

### Analytics

No tag manager loads until the client approves the container and the consent wording. Then add `GTM_ID:GTM-XXXXXXX`
to `VARS` in `scripts/deploy.mjs` and deploy. A saved enquiry pushes `generate_lead` to `dataLayer`, without personal details.

### After a deploy

Run the "Site check" workflow on GitHub (internal links and Lighthouse reports), or `BASE=<site> node scripts/check-links.mjs`.
