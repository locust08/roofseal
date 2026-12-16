// Organises the admin sidebar: collection labels, folders and order, as declared in seed/seed.json
// (a new database gets them from the seed; an existing one needs this script).
// Changes no content, fields, slugs or URLs.
// Usage: BASE=http://localhost:4322 node scripts/admin-sidebar.mjs
// Remote sites need EMDASH_TOKEN (administrator scope) and ALLOW_REMOTE=yes (see scripts/lib/api.mjs).
// Safe to run again: it changes only what still differs.
import {readFile} from 'node:fs/promises';
import {connect} from './lib/api.mjs';

const {call} = await connect();
const seed = JSON.parse(await readFile(new URL('../seed/seed.json', import.meta.url), 'utf8'));
const wanted = seed.collections.toSorted((a, b) => a.sortOrder - b.sortOrder);

const {items} = await call('GET', '/schema/collections');
const current = new Map(items.map((c) => [c.slug, c]));
const missing = wanted.filter((c) => !current.has(c.slug)).map((c) => c.slug);
if (missing.length) throw new Error(`Not on this site: ${missing.join(', ')}. Nothing was changed.`);

let changes = 0;
for (const {slug, label, labelSingular, group} of wanted) {
  const is = current.get(slug);
  const target = {label, labelSingular, group: group ?? null};
  const patch = Object.fromEntries(Object.entries(target).filter(([key, value]) => (is[key] ?? null) !== value));
  if (!Object.keys(patch).length) continue;
  await call('PUT', `/schema/collections/${slug}`, {json: patch});
  console.log(`updated ${slug}: ${Object.entries(patch).map(([key, value]) => `${key} = ${value ?? '(none)'}`).join(', ')}`);
  changes++;
}

// Collections this site has beyond the seed keep their place after the known ones.
const slugs = wanted.map((c) => c.slug);
if (items.map((c) => c.slug).slice(0, slugs.length).join() !== slugs.join()) {
  const extra = items.map((c) => c.slug).filter((slug) => !slugs.includes(slug));
  await call('POST', '/schema/collections/reorder', {json: {slugs: [...slugs, ...extra]}});
  console.log('updated order');
  changes++;
}
if (!changes) console.log(`unchanged: ${slugs.length} collections`);
