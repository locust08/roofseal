// Turns on the SEO panel (title, description, image, canonical, noindex) for the collections that
// have a public page, as declared in seed/seed.json, and adds the optional blog author, date and
// source fields. A new database gets both from the seed. Changes no content, slugs or URLs.
// Usage: BASE=http://localhost:4322 node scripts/enable-seo.mjs
// Remote sites need EMDASH_TOKEN (administrator scope) and ALLOW_REMOTE=yes (see scripts/lib/api.mjs).
// Safe to run again: it changes only what still differs.
import {readFile} from 'node:fs/promises';
import {connect} from './lib/api.mjs';

const {call} = await connect();
const seed = JSON.parse(await readFile(new URL('../seed/seed.json', import.meta.url), 'utf8'));
const wanted = seed.collections.filter((c) => c.supports.includes('seo')).map((c) => c.slug);

const {items} = await call('GET', '/schema/collections');
const current = new Map(items.map((c) => [c.slug, c]));
const missing = wanted.filter((slug) => !current.has(slug));
if (missing.length) throw new Error(`Not on this site: ${missing.join(', ')}. Nothing was changed.`);

let changes = 0;
for (const slug of wanted) {
  const supports = current.get(slug).supports ?? [];
  if (supports.includes('seo')) continue;
  await call('PUT', `/schema/collections/${slug}`, {json: {supports: [...supports, 'seo'], hasSeo: true}});
  console.log(`enabled SEO on ${slug}`);
  changes++;
}
// Optional blog fields: nothing is shown until an editor fills them in.
const BLOG_FIELDS = ['author_name', 'published_on', 'updated_on', 'sources'];
const have = new Set((await call('GET', '/schema/collections/resources/fields')).items.map((field) => field.slug));
for (const field of seed.collections.find((c) => c.slug === 'resources').fields.filter((f) => BLOG_FIELDS.includes(f.slug) && !have.has(f.slug))) {
  await call('POST', '/schema/collections/resources/fields', {json: field});
  console.log(`added resources.${field.slug}`);
  changes++;
}
if (!changes) console.log(`unchanged: ${wanted.length} collections`);
