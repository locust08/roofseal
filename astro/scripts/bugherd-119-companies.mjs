// BugHerd task 119, revised by the client: the four company names are listed once under the title,
// and the location blocks no longer carry company names.
// Usage: BASE=http://localhost:4322 node scripts/bugherd-119-companies.mjs
// Remote sites need EMDASH_TOKEN (content and schema permission) and ALLOW_REMOTE=yes (see scripts/lib/api.mjs).
// Safe to run again: it changes only what still differs.
import {readFile} from 'node:fs/promises';
import {connect} from './lib/api.mjs';

const {call} = await connect();
const read = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const [seed, contact] = await Promise.all(['../seed/seed.json', '../src/content/contact-defaults.json'].map(read));

const fields = async () => {
  const have = await call('GET', '/schema/collections/page_contact/fields');
  return have.items ?? have.fields;
};
if (!(await fields()).some((field) => field.slug === 'group_companies')) {
  const field = seed.collections.find((c) => c.slug === 'page_contact').fields.find((f) => f.slug === 'group_companies');
  await call('POST', '/schema/collections/page_contact/fields', {json: field});
  console.log('added field page_contact.group_companies');
}
const locations = (await fields()).find((field) => field.slug === 'locations');
if (locations.validation.subFields.some((sub) => sub.slug === 'companies')) {
  const subFields = locations.validation.subFields.filter((sub) => sub.slug !== 'companies');
  await call('PUT', '/schema/collections/page_contact/fields/locations', {json: {validation: {...locations.validation, subFields}}});
  console.log('removed sub-field companies from page_contact.locations');
}

const sorted = (value) => Array.isArray(value) ? value.map(sorted)
  : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, sorted(value[key])])) : value ?? '';

// Writes only the keys that differ, then publishes. Stops rather than publish somebody's unfinished draft.
const {item} = await call('GET', '/content/page_contact/contact');
if (item.draftRevisionId && item.draftRevisionId !== item.liveRevisionId) {
  throw new Error('page_contact/contact has unpublished changes. Publish or discard them in the admin, then run again.');
}
const wanted = {group_companies: contact.group_companies, locations: contact.locations};
const differing = Object.fromEntries(Object.entries(wanted).filter(([key, value]) => JSON.stringify(sorted(item.data[key])) !== JSON.stringify(sorted(value))));
if (!Object.keys(differing).length) console.log('unchanged page_contact/contact');
else {
  await call('PUT', '/content/page_contact/contact', {json: {data: differing}});
  await call('POST', '/content/page_contact/contact/publish', {json: {}});
  console.log(`updated page_contact/contact: ${Object.keys(differing).join(', ')}`);
}
