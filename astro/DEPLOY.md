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

## Variables and secrets

| Name | Where | Value |
| --- | --- | --- |
| `EMDASH_SITE_URL` | `--var` at deploy | `https://roofseal.sites.locus-t.com`. Without it the enquiry route and admin actions answer 503 |
| `ROOFSEAL_PROXY_SECRET` | `wrangler secret put` | The value already shared with the Sites proxy. Lets the site trust the visitor address the proxy signs |
| `ENQUIRY_ALLOWED_ORIGINS` | `--var` (optional) | Extra origins that may post enquiries, comma separated. The public address is always allowed |
| `ENQUIRY_IP_HEADER` | `--var` (optional) | Header holding the visitor address when the proxy signature is absent, for example `cf-connecting-ip` |
| `ENQUIRY_LIMIT_SECRET` | `wrangler secret put` | Any long random value. Hashes visitor addresses in the rate-limit table. If unset, the public URL is used and the hashes are guessable |

## Order

1. `npm run build && npm run check:bundle` in `astro/`. Size under the limit.
2. Create the D1 database, R2 bucket and KV namespace; put the ids in `wrangler.jsonc`.
3. `EMDASH_SITE_URL=https://roofseal.sites.locus-t.com npm run deploy`. Then set the two secrets.
4. Open the Worker's `workers.dev` address (GET only): `/` answers 200; `/studio/enquiries` 403; `/api/submit-enquiry` GET 405; a POST from another origin 403.
5. Create a first administrator (passkey) on the `workers.dev` address and a personal access token (admin → API tokens). Put the token in your own shell as `EMDASH_TOKEN`.
6. From `astro/`, with `ALLOW_REMOTE=yes EMDASH_TOKEN=… BASE=https://<worker>.workers.dev`: `node scripts/seed-content.mjs`, then `node scripts/migrate.mjs`. The migration prints counts that must equal the source.
7. `node scripts/export-enquiries.mjs --live`, then `ALLOW_REMOTE=yes node scripts/import-enquiries.mjs --remote --dry-run`, check the counts, run without `--dry-run`, run again and check nothing was added.
8. Check the `workers.dev` address against the live site: `ASTRO_BASE=https://<worker>.workers.dev node --test tests/parity.test.mjs tests/ported-images.test.mjs` from `astro/`.
9. Freeze edits on the old site. Re-run steps 6 and 7 (they create only what is missing).
10. Switch: set the proxy's `UPSTREAM_ORIGIN` variable to the new Worker's address, run `node scripts/cloudflare/prepare-domain-proxy.mjs` from the repository root, and redeploy the proxy through the Sites source workflow (see `infrastructure/roofseal-proxy/README.md`).
11. On the public address: run the same parity tests; send one enquiry from the public site and delete it in the admin screen; check that a POST with another origin is refused.
12. Delete the throwaway administrator and token from the new database; the owner creates the real administrator and editor accounts on the public address (passkeys are tied to the address).

## Roll back

Point the proxy's `UPSTREAM_ORIGIN` back to `https://roofseal.easondev.workers.dev` (or remove the variable) and redeploy it. The old Worker, database and bucket were never changed. Enquiries received on the new site meanwhile are in `rf_enquiries`; export them first with the admin screen or `wrangler d1 execute DB --remote --command "SELECT * FROM rf_enquiries"`.

## What the owner does

- Approves each step above that creates, deploys, imports or switches.
- Registers the passkeys, creates the API token, runs `wrangler login` and `wrangler secret put`.
- Runs the Sites source workflow to redeploy the proxy.

## Not done on purpose

- No sitemap, search page or image resizing beyond the card pictures: the live site has none.
- No change to the old site's data. Email and Google Sheets delivery stay off; career applications stay closed.
- The `roofseal-spike*` resources in the account stay until the owner says to delete them.
