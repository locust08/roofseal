// Applies the content part of BugHerd task 119 (Contact Us details and opening hours).
// Usage: BASE=http://localhost:4322 node scripts/bugherd-119.mjs
// Remote sites need EMDASH_TOKEN (content and schema) and ALLOW_REMOTE=yes (see scripts/lib/api.mjs).
// Safe to run again: it changes only what still differs.
import {readFile} from 'node:fs/promises';
import {connect} from './lib/api.mjs';

const {call} = await connect();
const read = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const [seed, contact, site] = await Promise.all(['../seed/seed.json', '../src/content/contact-defaults.json', '../src/content/site-defaults.json'].map(read));

const have = await call('GET', '/schema/collections/page_contact/fields');
if (!(have.items ?? have.fields).some((field) => field.slug === 'locations')) {
  const field = seed.collections.find((c) => c.slug === 'page_contact').fields.find((f) => f.slug === 'locations');
  await call('POST', '/schema/collections/page_contact/fields', {json: field});
  console.log('added field page_contact.locations');
}

const sorted = (value) => Array.isArray(value) ? value.map(sorted)
  : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, sorted(value[key])])) : value ?? '';

// Writes only the keys that differ, then publishes. Stops rather than publish somebody's unfinished draft.
async function update(collection, slug, data) {
  const {item} = await call('GET', `/content/${collection}/${slug}`);
  if (item.draftRevisionId && item.draftRevisionId !== item.liveRevisionId) {
    throw new Error(`${collection}/${slug} has unpublished changes. Publish or discard them in the admin, then run again.`);
  }
  const differing = Object.fromEntries(Object.entries(data).filter(([key, value]) => JSON.stringify(sorted(item.data[key])) !== JSON.stringify(sorted(value))));
  if (!Object.keys(differing).length) return console.log(`unchanged ${collection}/${slug}`);
  await call('PUT', `/content/${collection}/${slug}`, {json: {data: differing}});
  await call('POST', `/content/${collection}/${slug}/publish`, {json: {}});
  console.log(`updated ${collection}/${slug}: ${Object.keys(differing).join(', ')}`);
}

await update('page_contact', 'contact', {details_heading: contact.details_heading, locations: contact.locations});
await update('site_settings', 'main', {hours: site.hours});
