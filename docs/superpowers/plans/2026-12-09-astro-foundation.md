# Astro Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new Astro and EmDash app in `astro/` that serves the About page, header and footer looking as they do today, with their content editable.

**Architecture:** Astro server pages read EmDash entries and menus, fill any empty value from defaults bundled in code, and pass plain data to one React root (shell plus page) with `client:load`. Components and styles are copied from the Next.js app; the Next.js app is not changed.

**Tech Stack:** `emdash` 1.7.1, `@emdash-cms/cloudflare` 1.7.1, `astro` 7.4.14, `@astrojs/cloudflare` 14.4.10, `@astrojs/react` 7.1.9, React 19.2.4, Tailwind v4 through `@tailwindcss/vite`, `@fontsource-variable/inter`, `@fontsource-variable/plus-jakarta-sans`.

**Spec:** `docs/superpowers/specs/2026-12-09-astro-emdash-design.md` and `docs/superpowers/specs/2026-12-09-astro-emdash-spike-results.md`

## Global Constraints

- Branch `astro-site`, created from `spike/astro-emdash`. Local commits only, no push.
- Local only: no Cloudflare resource is created or changed, nothing is deployed, `spikes/` Workers are left alone.
- Do not change `src/`, the root `wrangler.jsonc`, `infrastructure/` or the live site. Root `tsconfig.json` and `eslint.config.mjs` only gain an exclusion for `astro/`.
- The approved design and animations do not visibly change. No new copy.
- `output: "server"`. No `sandboxRunner`, no `LOADER` binding.
- `publicDir` is `../public`; the 234 MB of assets is not duplicated.
- Dev server port 4322. `wrangler.jsonc` has no `database_id` (adding one later empties local data).
- Every EmDash value may be `null`.
- Every collection supports `["drafts", "revisions", "preview"]`.
- Heading emphasis is written `*like this*`; bold `**like this**`; a blank line starts a paragraph.
- BugHerd's script is not added in this stage.
- Commit messages end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- Editing a heading with emphasis, or copy with several paragraphs, directly on the page keeps the asterisks and paragraph breaks (Task 5).
- A cleared or never-filled text, image or list shows the bundled content, not an empty hole or a 500 (Task 4).
- Text containing `<`, `&` or an unmatched `*` is shown as written, never as markup (Task 2).
- A menu with a removed item, or a dropdown left with no children, still renders the header (Task 3).
- Running the content script again after an editor changed something does not overwrite or duplicate it (Task 4).

## Out of this stage

Other pages and their links (they 404 in the new app), the call-to-action block (first used by a later page), contact and quote form drafts, redirects, enquiries, data migration, deployment.

---

### Task 1: App skeleton with the current design system

**Files:**
- Create: `astro/{package.json,astro.config.mjs,wrangler.jsonc,tsconfig.json,.gitignore}`, `astro/src/{worker.ts,live.config.ts}`, `astro/seed/seed.json` (empty `collections`, `menus`), `astro/src/styles/{globals.css,roofseal.css,fonts.css}`, `astro/src/layouts/Base.astro`, `astro/src/pages/404.astro`
- Modify: `tsconfig.json`, `eslint.config.mjs`
- Test: `astro/tests/app.test.mjs`

**Interfaces:**
- Consumes: the working configuration in `spikes/emdash/`.
- Produces: `Base.astro` with props `{ title: string; description?: string }` and a default slot; `npm run dev` on 4322; npm scripts `dev`, `build`, `typecheck` (`astro check`), `test` (`node --test --test-force-exit --test-concurrency=1 tests/*.test.mjs`).

- [ ] **Step 1: Write the failing test**

```js
const base = process.env.ASTRO_BASE ?? 'http://localhost:4322';
test('unknown address renders the styled 404', async () => {
  const r = await fetch(base + '/no-such-page');
  assert.equal(r.status, 404);
  const html = await r.text();
  assert.match(html, /<html[^>]*lang="en"/);
  assert.match(html, /Page not found/);
});
```

- [ ] **Step 2: Run it.** `cd astro && npm test`. Expected: FAIL, connection refused.
- [ ] **Step 3: Implement.** Copy `src/app/globals.css` and `src/app/roofseal.css`; `fonts.css` imports the two fontsource packages and sets `--font-inter` and `--font-jakarta`. `title` renders as `<title> | Roofseal`.
- [ ] **Step 4: Run it again.** Expected: PASS. `npm run build` exits 0. Root `npm run typecheck` and `npm run lint` report 0 errors.
- [ ] **Step 5: Commit** `git add astro tsconfig.json eslint.config.mjs && git commit -m "astro: app skeleton"`

### Task 2: Content helpers

**Files:**
- Create: `astro/src/content/{format.ts,defaults.ts}`, `astro/src/components/shared/Text.tsx`
- Test: `astro/tests/format.test.mjs`

**Interfaces:**
- Produces:
  - `parseInline(value: string): Array<{ text: string; mark?: "em" | "strong" }>`
  - `paragraphs(value: string): string[]`
  - `withDefaults<T extends Record<string, unknown>>(data: Record<string, unknown> | null | undefined, defaults: T): T`: a `null`, `undefined`, blank string or empty array takes the default.
  - `mediaSrc(value: unknown, fallback: string): string`: `/_emdash/api/media/file/<meta.storageKey or id>`, else `fallback`. (Checked against `getPublicMediaUrl` before use.)
  - `type EditAttr = { "data-emdash-ref"?: string }`
  - `<Inline value />` renders `parseInline` as React nodes; `<Raw value edit as />` renders the stored string verbatim in one element with `white-space: pre-wrap`.

- [ ] **Step 1: Write the failing tests**

```js
test('emphasis and bold are split out', () => assert.deepEqual(parseInline('A *roof* by **us**'),
  [{text: 'A '}, {text: 'roof', mark: 'em'}, {text: ' by '}, {text: 'us', mark: 'strong'}]));
test('unmatched markers and angle brackets stay as text', () =>
  assert.deepEqual(parseInline('5 * 3 <b> & co'), [{text: '5 * 3 <b> & co'}]));
test('blank lines separate paragraphs', () => assert.deepEqual(paragraphs('one\n\ntwo\n'), ['one', 'two']));
test('empty values take the default', () => assert.deepEqual(
  withDefaults({a: null, b: '  ', c: [], d: 'kept'}, {a: 'A', b: 'B', c: [1], d: 'D'}),
  {a: 'A', b: 'B', c: [1], d: 'kept'}));
test('missing entry takes every default', () => assert.deepEqual(withDefaults(null, {a: 'A'}), {a: 'A'}));
```

- [ ] **Step 2: Run.** `node --test tests/format.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** the signatures above.
- [ ] **Step 4: Run.** Expected: PASS, 5 tests.
- [ ] **Step 5: Commit** `"astro: content helpers"`

### Task 3: Header, footer, menus and site settings

**Files:**
- Create: `astro/src/components/shared/{site-shell.tsx,ui.tsx,BlurHeading.tsx,PageFades.tsx,enquiry-context.tsx,assets.ts}` and their CSS modules (copied), `astro/src/lib/links.ts` (`categoryHref`, `parseQuoteItems`, `QuoteItem`), `astro/src/content/{site.ts,site-defaults.ts}`
- Modify: `astro/seed/seed.json`
- Test: `astro/tests/shell.test.mjs`

**Interfaces:**
- Consumes: Task 2 helpers.
- Produces:
  - `loadSite(): Promise<Site>` with `Site = { settings: SiteSettings; edit: Record<keyof SiteSettings, EditAttr>; menus: { primary: NavItem[]; footer: Array<{ title: string; items: NavItem[] }>; legal: NavItem[] } }`, `NavItem = { label: string; href: string; children: NavItem[] }`
  - `<SiteShell site pathname>` (replaces `usePathname`; `openEnquiry` uses `window.location.assign`)
  - Collection `site_settings`, one entry slug `main`. Fields: `address` (text), `email`, `phone_office`, `phone_mobile`, `facebook_url`, `linkedin_url`, `whatsapp_number`, `newsletter_title`, `copyright` (string), `newsletter_text`, `disclaimer`, `company_intro`, `company_details`, `company_range`, `company_closing` (text), `hours` (repeater `label`, `time`; 1 to 3).
  - Menus `primary` (three levels), `footer-quick`, `footer-metal`, `footer-doors`, `footer-resources`, `footer-legal`. A footer column's title is its menu's label.
  - Defaults in `site-defaults.ts` and `seed.json` are the exact strings and links in `src/components/sites/roofseal/shared/{site-shell,company-copy}.tsx`; WhatsApp `60126388476`.

An item with grandchildren renders as the product mega menu, with children as a dropdown, otherwise as a link. `tel:` links are the displayed number with everything but digits and `+` removed, and `(60)` read as `+60`.

- [ ] **Step 1: Write the failing tests.** Add a temporary route `src/pages/shell-check.astro` that renders the shell with an empty `<main>`.

```js
const html = await (await fetch(base + '/shell-check')).text();
for (const href of ['/about', '/why-roofseal', '/contact-us', '/quote-list', '/terms-and-conditions', '/privacy-policy'])
  assert.ok(html.includes(`href="${href}"`), href);
assert.match(html, /enquiry@roofseal\.com\.my/);
assert.match(html, /href="tel:\+60387234776"/);
assert.match(html, /href="https:\/\/wa\.me\/60126388476"/);
assert.doesNotMatch(html, /data-emdash-ref/);
```

A second test signs in with `/_emdash/api/setup/dev-bypass`, deletes one item from `footer-quick` through the menus API, asserts the page is 200 without that link, and restores it.

- [ ] **Step 2: Run.** Expected: FAIL, 404.
- [ ] **Step 3: Implement.** Copy the components, replace `next/link` with `<a>`, take navigation and copy from `site`.
- [ ] **Step 4: Run.** Expected: PASS. In the browser at 1920×945, 768×1024 and 375×812, header, mega menu, mobile menu, dropdowns, footer and Escape-to-close behave as on the live site.
- [ ] **Step 5: Commit** `"astro: header, footer, menus and site settings"`

### Task 4: About page, end to end

**Files:**
- Create: `astro/src/pages/about.astro`, `astro/src/components/about/{AboutPage.tsx,about.module.css}`, `astro/src/content/{about.ts,about-defaults.ts}`, `astro/scripts/seed-content.mjs`
- Delete: `astro/src/pages/shell-check.astro` (Task 3 tests move to `/about`)
- Modify: `astro/seed/seed.json`
- Test: `astro/tests/about.test.mjs`

**Interfaces:**
- Consumes: `Base.astro`, `loadSite`, `SiteShell`, Task 2 helpers.
- Produces:
  - `loadAbout(): Promise<{ content: AboutContent; edit: Record<keyof AboutContent, EditAttr> }>`
  - Collection `page_about`, one entry slug `about`. Strings: `seo_title`, `seo_description`, `intro_heading`, `read_more_label`, `read_less_label`, `values_heading`, `vision_title`, `mission_title`, `team_heading`, `certs_heading`, `milestones_heading`, `esg_heading`. Text: `vision_text`, `mission_text`, `team_text`, `certs_text`, `milestones_text`, `esg_text`. Images: `collage_top`, `collage_bottom`, `collage_right`, `team_photo`. Repeaters: `values` (`label`; exactly 6), `cert_logos` (`image`, `alt`; exactly 3), `certificates` (`image`, `alt`; exactly 2), `milestones` (`year`, `text`, `image`; 3 to 12), `esg` (`title`, `bullets` one per line, `image`; exactly 3).
  - `seed-content.mjs`: `BASE=<url> node scripts/seed-content.mjs`. Signs in with dev-bypass (local only), uploads images from `../public` once (matched by filename), creates and publishes `site_settings/main` and `page_about/about` **only if they do not exist**.
  - Value icons, decorative shapes and animation settings stay in code. The company copy comes from `site_settings`.

- [ ] **Step 1: Write the failing tests**

```js
// Visible text of <main> and <footer> matches the live site, ignoring whitespace.
const text = (html) => ['main', 'footer'].map((tag) => (html.match(new RegExp(`<${tag}[\\s\\S]*</${tag}>`))?.[0] ?? '')
  .replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, '')).join('|');
const live = process.env.BASELINE ?? 'https://roofseal.sites.locus-t.com';
assert.equal(text(await (await fetch(base + '/about')).text()), text(await (await fetch(live + '/about')).text()));
```

Further tests, through the content API with the dev-bypass cookie, each restoring what it changed:
- publishing `team_heading = 'Changed *heading*'` shows `Changed <em` on `/about`;
- publishing `team_text = null`, `team_photo = null` and `milestones = []` still returns 200 with the default text, image and years `1990`;
- after changing `team_text`, running `seed-content.mjs` again leaves the change, and the media count is unchanged.

- [ ] **Step 2: Run.** Expected: FAIL, `/about` is 404.
- [ ] **Step 3: Implement.** Defaults are the exact strings and asset paths in `AboutPage.tsx` and `about/page.tsx`.
- [ ] **Step 4: Run** `node scripts/seed-content.mjs` then `npm test`. Expected: PASS. Screenshots of `/about` at the three widths match the live page; Read More, the milestone carousel, ESG panels, heading blur and fades work, with no console errors.
- [ ] **Step 5: Commit** `"astro: About page from EmDash"`

### Task 5: Click-to-edit and preview

**Files:**
- Modify: `astro/src/components/about/AboutPage.tsx`, `astro/src/components/shared/{Text.tsx,site-shell.tsx}`, `astro/src/pages/about.astro`
- Test: `astro/tests/editing.test.mjs`

**Interfaces:**
- Consumes: `edit` maps from `loadSite` and `loadAbout`, `<Raw>`.
- Produces: a rule every later page follows. EmDash saves an element's plain text over the field, so an element carries `data-emdash-ref` only when, in edit mode, it contains exactly the stored string. Formatted fields therefore render through `<Raw>` while editing (asterisks visible, no blur animation) and through `<Inline>` otherwise. A list carries the ref on its container and opens the admin. An image carries it on its wrapper.

- [ ] **Step 1: Write the failing tests**

```js
// editor cookie = dev-bypass cookies + 'emdash-edit-mode=true'
assert.match(editorHtml, /<h2[^>]*data-emdash-ref="[^"]*team_heading[^"]*"[^>]*>\*Experienced Roofing Specialists \*Behind Every Solution<\/h2>/);
for (const [, inner] of editorHtml.matchAll(/<(?:h1|h2|p|span)[^>]*data-emdash-ref="[^"]*(?:heading|text|title|company_\w+)[^"]*"[^>]*>([\s\S]*?)<\/(?:h1|h2|p|span)>/g))
  assert.doesNotMatch(inner, /<(?!!--)/, inner);
assert.match(editorHtml, /data-emdash-ref="[^"]*milestones[^"]*"/);
assert.doesNotMatch(anonymousHtmlWithEditCookie, /data-emdash-ref/);
```

Plus: save `team_heading = 'Draft *only*'` without publishing; `/about` does not show it; the URL from `POST /_emdash/api/content/page_about/about/preview-url` shows `Draft <em` to a visitor.

- [ ] **Step 2: Run.** Expected: FAIL on the first assertion.
- [ ] **Step 3: Implement** the rule above.
- [ ] **Step 4: Run.** Expected: all PASS. In the browser: edit the team heading and the company introduction on the page, publish, and confirm emphasis, bold and paragraph breaks survive; replace one image.
- [ ] **Step 5: Commit** `"astro: click-to-edit and preview on About"`
