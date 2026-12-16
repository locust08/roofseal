// BugHerd task 121: weekday opening hours become "8:30 AM - 5:30 PM" (Contact Us and footer share this field).
// Usage: BASE=http://localhost:4322 node scripts/bugherd-121.mjs
// Remote sites need EMDASH_TOKEN (content permission) and ALLOW_REMOTE=yes (see scripts/lib/api.mjs).
// Safe to run again: it changes only what still differs.
import {readFile} from 'node:fs/promises';
import {connect} from './lib/api.mjs';

const {call} = await connect();
const {hours} = JSON.parse(await readFile(new URL('../src/content/site-defaults.json', import.meta.url), 'utf8'));

const {item} = await call('GET', '/content/site_settings/main');
if (item.draftRevisionId && item.draftRevisionId !== item.liveRevisionId) {
  throw new Error('site_settings/main has unpublished changes. Publish or discard them in the admin, then run again.');
}
const flat = (rows) => JSON.stringify((rows ?? []).map(({label, time}) => [label, time ?? '']));
if (flat(item.data.hours) === flat(hours)) console.log('unchanged site_settings/main');
else {
  await call('PUT', '/content/site_settings/main', {json: {data: {hours}}});
  await call('POST', '/content/site_settings/main/publish', {json: {}});
  console.log('updated site_settings/main: hours');
}
