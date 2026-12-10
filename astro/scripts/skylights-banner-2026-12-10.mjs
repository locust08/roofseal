// BugHerd task 109: puts the supplied photograph on the Skylights banner. Changes nothing else.
// Usage: BASE=http://localhost:4322 node scripts/skylights-banner-2026-12-10.mjs
// Remote sites need EMDASH_TOKEN and ALLOW_REMOTE=yes (see scripts/lib/api.mjs). Safe to run again.
import {readFile} from 'node:fs/promises';
import {connect} from './lib/api.mjs';

const {call} = await connect();
const {item} = await call('GET', '/content/categories/skylights');
if (item.draftRevisionId && item.draftRevisionId !== item.liveRevisionId) {
  throw new Error('categories/skylights has unpublished changes. Publish or discard them in the admin, then run again.');
}
const file = await readFile(new URL('../../public/sites/roofseal/bugherd/banner-skylights.webp', import.meta.url));
const form = new FormData();
form.set('file', new File([file], 'banner-skylights.webp', {type: 'image/webp'}));
const media = (await call('POST', '/media', {form})).item;
if (item.data.banner_image?.id === media.id) console.log('unchanged categories/skylights');
else {
  const banner_image = {id: media.id, alt: 'Skylights', provider: 'local', width: media.width ?? undefined, height: media.height ?? undefined, meta: {storageKey: media.storageKey}};
  await call('PUT', '/content/categories/skylights', {json: {data: {banner_image}}});
  await call('POST', '/content/categories/skylights/publish', {json: {}});
  console.log('updated categories/skylights: banner_image');
}
