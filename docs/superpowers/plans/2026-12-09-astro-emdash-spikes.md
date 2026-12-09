# Astro + EmDash Spikes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prove, with a throwaway app, the four things the design depends on before the real rebuild starts.

**Architecture:** A disposable Astro + EmDash app in `spikes/emdash/`, with one React page, one custom D1-backed route and one admin-only page, first run locally and then on throwaway Cloudflare resources behind a test proxy. The only output that is kept is a results document.

**Tech Stack:** `emdash` 1.7.1, `@emdash-cms/cloudflare` 1.7.1, `astro` ^7.3.2, `@astrojs/cloudflare` ^14.3.1, `@astrojs/react` ^7.0.0, React 19.2.4, `wrangler` ^4.125.0, `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-09-astro-emdash-design.md`

This plan covers step 1 of the spec's order of work only. Steps 2 to 6 get their own plans after the results are known.

## Global Constraints

- Work on branch `spike/astro-emdash`, created from `codex/payload-cms`.
- Local commits on that branch only. No push.
- Do not change the live app, its `wrangler.jsonc`, the `roofseal` Worker, `roofseal-preview-cms`, `roofseal-preview-media` or the domain proxy.
- Creating Cloudflare resources, deploying and deleting them each need the user's go-ahead at the time.
- No `sandboxRunner` and no `LOADER` binding.
- No real client data or real enquiries in the spike.
- The user creates every passkey themselves. Secrets are never committed.
- Custom table names start with `rf_` (`_emdash_*`, `_plugin_*` and `ec_*` belong to EmDash).
- Editor role is 40, Admin is 50.

## Review Focus

- A draft entry requested by an anonymous visitor returns 404, not the draft (Task 1).
- Anonymous HTML contains no `data-emdash-ref` attribute (Task 2).
- An editor (role 40), not only an anonymous visitor, is refused the enquiries page (Task 4).
- Behind a proxy, two different visitors do not share one rate-limit bucket (Task 5).
- Behind a proxy, a passkey created at the public address still signs in (Task 5).

---

### Task 1: EmDash app with one React page

**Files:**
- Create: `spikes/emdash/{package.json,astro.config.mjs,wrangler.jsonc,tsconfig.json,.gitignore}`
- Create: `spikes/emdash/src/{live.config.ts,worker.ts,pages/notes/[slug].astro,components/Note.tsx}`
- Create: `spikes/emdash/seed/seed.json`
- Test: `spikes/emdash/tests/content.test.mjs`
- Modify: `tsconfig.json` (add `"spikes"` to `exclude`), `eslint.config.mjs` (add `"spikes/**"` to `globalIgnores`)

**Interfaces:**
- Produces: dev server at `http://localhost:4321`; bindings `DB` (D1 `roofseal-spike`) and `MEDIA` (R2 `roofseal-spike-media`); route `/notes/{slug}`; `Note(props: { title: string; edit?: Record<string, unknown> })`; tests read `process.env.SPIKE_BASE ?? "http://localhost:4321"`.

Setup files follow the `blog-cloudflare` template (https://github.com/emdash-cms/emdash/tree/main/templates/blog-cloudflare): `output: "server"`, `adapter: cloudflare()`, `react()`, `emdash({ database: d1({ binding: "DB" }), storage: r2({ binding: "MEDIA" }) })`; `worker.ts` re-exports from `@emdash-cms/cloudflare/worker`; `live.config.ts` defines `_emdash` with `emdashLoader()`. `package.json` uses the real npm versions above, not `catalog:`.

- [ ] **Step 1: Write the failing test**

```js
import assert from 'node:assert/strict';
import {test} from 'node:test';
const base = process.env.SPIKE_BASE ?? 'http://localhost:4321';

test('published entry renders through React on the server', async () => {
  const r = await fetch(base + '/notes/hello');
  assert.equal(r.status, 200);
  assert.match(await r.text(), /<h1[^>]*>Hello<\/h1>/);
});

test('draft entry is not public', async () => {
  assert.equal((await fetch(base + '/notes/secret')).status, 404);
});
```

- [ ] **Step 2: Create the app and seed**

Seed collection `notes` with field `title` (string, required), `supports: ["drafts","revisions"]`; entries `hello` (title `Hello`, published) and `secret` (title `Secret`, draft). The page uses `getEmDashEntry("notes", slug)` and renders `<Note client:load ... />`, returning status 404 when `entry` is null.

- [ ] **Step 3: Validate the seed**

Run in `spikes/emdash`: `npx emdash seed seed/seed.json --validate`
Expected: no errors.

- [ ] **Step 4: Start and set up**

Run: `npm install`, then `npm run dev`. Open `http://localhost:4321/_emdash/admin/`. The user completes the setup wizard with their own passkey and chooses to include sample content.

- [ ] **Step 5: Run the tests**

Run: `node --test tests/content.test.mjs`
Expected: 2 pass.

- [ ] **Step 6: Confirm the live app is unaffected**

Run at the repository root: `npm run typecheck && npm run lint`
Expected: no new errors.

- [ ] **Step 7: Commit**

```bash
git add spikes/emdash tsconfig.json eslint.config.mjs
git commit -m "spike: EmDash with a React page"
```

### Task 2: Click-to-edit through React

**Files:**
- Modify: `spikes/emdash/src/pages/notes/[slug].astro`, `spikes/emdash/src/components/Note.tsx`
- Test: `spikes/emdash/tests/content.test.mjs`

**Interfaces:**
- Consumes: `Note` and `/notes/{slug}` from Task 1.

- [ ] **Step 1: Add the anonymous test**

```js
test('anonymous HTML carries no edit attributes', async () => {
  assert.doesNotMatch(await (await fetch(base + '/notes/hello')).text(), /data-emdash-ref/);
});
```

- [ ] **Step 2: Pass the edit attributes into React**

Pass `entry.edit.title` as the `edit` prop and spread it on the `<h1>`.

- [ ] **Step 3: Run the tests**

Run: `node --test tests/content.test.mjs`
Expected: 3 pass.

- [ ] **Step 4: Check as a signed-in editor in the browser**

Pass means all of: the edit toolbar appears; the `<h1>` has `data-emdash-ref`; editing the title on the page and publishing changes what an anonymous request returns; the console shows no hydration error. Record each result.

- [ ] **Step 5: Repeat for an image field and a repeater row**

Add `photo` (image) and `points` (repeater with string `text`) to the collection in the admin, render both in `Note`, and record whether each is editable on the page or only in the admin.

- [ ] **Step 6: Commit**

```bash
git add spikes/emdash
git commit -m "spike: click-to-edit through React"
```

### Task 3: Enquiry route on its own D1 table

**Files:**
- Create: `spikes/emdash/sql/enquiries.sql`, `spikes/emdash/src/pages/api/submit-enquiry.ts`
- Test: `spikes/emdash/tests/enquiry.test.mjs`

**Interfaces:**
- Produces: tables `rf_enquiries(id INTEGER PRIMARY KEY, reference TEXT UNIQUE NOT NULL, name TEXT NOT NULL, created_at TEXT NOT NULL)` and `rf_enquiry_limits(key TEXT PRIMARY KEY, count INTEGER NOT NULL)`; `POST /api/submit-enquiry` with JSON `{reference, name}` returning 201, 403, 415 or 429.

- [ ] **Step 1: Write the failing test**

```js
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {randomUUID} from 'node:crypto';
const base = process.env.SPIKE_BASE ?? 'http://localhost:4321';
const send = (headers = {}, ip = randomUUID()) => fetch(base + '/api/submit-enquiry', {
  method: 'POST',
  headers: {'content-type': 'application/json', origin: base, 'x-spike-ip': ip, ...headers},
  body: JSON.stringify({reference: randomUUID(), name: 'Spike Test'}),
});

test('same origin saves', async () => assert.equal((await send()).status, 201));
test('foreign origin is refused', async () => assert.equal((await send({origin: 'https://example.com'})).status, 403));
test('non-JSON is refused', async () => assert.equal((await send({'content-type': 'text/plain'})).status, 415));
test('sixth submission from one address is limited', async () => {
  const ip = randomUUID();
  const codes = [];
  for (let i = 0; i < 6; i++) codes.push((await send({}, ip)).status);
  assert.deepEqual(codes, [201, 201, 201, 201, 201, 429]);
});
```

`x-spike-ip` is trusted by the spike only, so each test gets its own bucket.

- [ ] **Step 2: Run it to see it fail**

Run: `node --test tests/enquiry.test.mjs`
Expected: FAIL with status 404.

- [ ] **Step 3: Add the tables and route**

Reach D1 with `import { env } from "cloudflare:workers"` and `env.DB`. Check `Origin` in the route: neither Astro nor EmDash checks it for a JSON POST outside `/_emdash`. Limit with the same atomic UPSERT shape as `src/enquiries/submission.ts` (`ON CONFLICT(key) DO UPDATE SET count = count + 1 WHERE count < 5 RETURNING key`).

Run: `npx wrangler d1 execute DB --local --file sql/enquiries.sql`
Expected: success.

- [ ] **Step 4: Run all tests**

Run: `node --test --test-force-exit tests/*.test.mjs`
Expected: 7 pass. A foreign-origin or text request refused by Astro's own check with 403 instead of 415 is a finding: record it.

- [ ] **Step 5: Record migration coexistence**

Restart the dev server and open the admin. Pass means EmDash starts without migration errors and the `rf_` rows are still there (`npx wrangler d1 execute DB --local --command "SELECT count(*) FROM rf_enquiries"`).

- [ ] **Step 6: Commit**

```bash
git add spikes/emdash
git commit -m "spike: enquiry route on custom D1 tables"
```

### Task 4: Admin-only enquiries page

**Files:**
- Create: `spikes/emdash/src/pages/studio/enquiries.astro`
- Test: `spikes/emdash/tests/studio.test.mjs`

**Interfaces:**
- Consumes: `rf_enquiries` from Task 3; `Astro.locals.user` with numeric `role`.

- [ ] **Step 1: Write the failing test**

```js
import assert from 'node:assert/strict';
import {test} from 'node:test';
const base = process.env.SPIKE_BASE ?? 'http://localhost:4321';

test('anonymous visitor gets no enquiry data', async () => {
  const r = await fetch(base + '/studio/enquiries', {redirect: 'manual'});
  assert.equal(r.status, 403);
  assert.doesNotMatch(await r.text(), /Spike Test/);
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `node --test tests/studio.test.mjs`
Expected: FAIL with status 404.

- [ ] **Step 3: Build the page**

Return 403 unless `Astro.locals.user?.role >= 50`. Otherwise list `reference`, `name`, `created_at`. Send `Cache-Control: no-store`.

- [ ] **Step 4: Run the test**

Run: `node --test tests/studio.test.mjs`
Expected: 1 pass.

- [ ] **Step 5: Check both roles in the browser**

Pass means the admin sees the rows and an invited editor (role 40) gets 403. The user creates the editor account and its passkey, in a second browser profile.

- [ ] **Step 6: Commit**

```bash
git add spikes/emdash
git commit -m "spike: admin-only enquiries page"
```

### Task 5: Cloudflare, behind a proxy

**Files:**
- Create: `spikes/emdash/proxy/{worker.ts,wrangler.jsonc}`
- Modify: `spikes/emdash/wrangler.jsonc` (Worker `roofseal-spike`, `vars.EMDASH_SITE_URL` = proxy URL)

**Interfaces:**
- Consumes: everything above. The proxy Worker `roofseal-spike-proxy` forwards to `roofseal-spike` and signs the visitor address the way `infrastructure/roofseal-proxy/worker.ts` does.

- [ ] **Step 1: Ask the user**

Name what will be created: Workers `roofseal-spike` and `roofseal-spike-proxy`, D1 `roofseal-spike`, R2 `roofseal-spike-media`, in the account in the root `wrangler.jsonc`. Wait for a yes.

- [ ] **Step 2: Deploy and apply the tables**

The route verifies the proxy signature using `src/enquiries/client-address.ts` as the reference and drops `x-spike-ip` trust when `EMDASH_SITE_URL` is set. Set `ROOFSEAL_PROXY_SECRET` with `wrangler secret put` on both Workers, using a new spike value.

Run: `npm run build && npx wrangler deploy`, then deploy the proxy, then `npx wrangler d1 execute DB --remote --file sql/enquiries.sql`.
Expected: both URLs respond.

- [ ] **Step 3: Check sign-in through the proxy**

Pass means: setup wizard and passkey work at the proxy URL; sign out and in again works; a preview link shows the `secret` draft; click-to-edit works (if Task 2 passed); publishing an image upload stores it in R2.

- [ ] **Step 4: Check enquiries through the proxy**

Pass means: the proxy origin gets 201, a foreign origin 403; six submissions from one network get 429 on the sixth; a submission from a second network (user's phone on mobile data) still gets 201.

- [ ] **Step 5: Commit**

```bash
git add spikes/emdash
git commit -m "spike: Cloudflare behind a proxy"
```

### Task 6: Results

**Files:**
- Create: `docs/superpowers/specs/2026-12-09-astro-emdash-spike-results.md`

- [ ] **Step 1: Write the results**

One row per question with pass, fail or partial and the evidence: React rendering and draft privacy; click-to-edit (text, image, repeater); custom D1 tables beside EmDash; admin-only page; passkeys, preview, origin and rate limit through the proxy; EmDash and Astro versions that worked. For each fail, state what it changes in the spec.

- [ ] **Step 2: Commit**

```bash
git add docs/superpowers/specs docs/superpowers/plans/2026-12-09-astro-emdash-spikes.md
git commit -m "docs: Astro and EmDash spike results"
```

- [ ] **Step 3: Ask about cleanup and next step**

Report to the user. Ask whether to delete the four spike Cloudflare resources, and wait. The foundation plan is written only after this.
