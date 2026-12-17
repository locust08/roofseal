// BugHerd task 122: puts the supplied group photograph in the About page's team section. Changes nothing else.
// Usage: BASE=http://localhost:4322 node scripts/bugherd-122.mjs
// Remote sites need EMDASH_TOKEN (content permission) and ALLOW_REMOTE=yes (see scripts/lib/api.mjs). Safe to run again.
import {readFile} from 'node:fs/promises';
import {connect} from './lib/api.mjs';

const {call} = await connect();
const {item} = await call('GET', '/content/page_about/about');
if (item.draftRevisionId && item.draftRevisionId !== item.liveRevisionId) {
  throw new Error('page_about/about has unpublished changes. Publish or discard them in the admin, then run again.');
}
const file = await readFile(new URL('../../public/sites/roofseal/bugherd/about-team.webp', import.meta.url));
const form = new FormData();
form.set('file', new File([file], 'about-team.webp', {type: 'image/webp'}));
const media = (await call('POST', '/media', {form})).item;
if (item.data.team_photo?.id === media.id) console.log('unchanged page_about/about');
else {
  const team_photo = {id: media.id, alt: item.data.team_photo?.alt || 'Roofseal team', provider: 'local', width: media.width ?? undefined, height: media.height ?? undefined, meta: {storageKey: media.storageKey}};
  await call('PUT', '/content/page_about/about', {json: {data: {team_photo}}});
  await call('POST', '/content/page_about/about/publish', {json: {}});
  console.log('updated page_about/about: team_photo');
}
