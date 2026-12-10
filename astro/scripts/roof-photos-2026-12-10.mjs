// Gives nine Metal Roof projects the larger photographs from the client's old website.
// Usage: BASE=http://localhost:4322 node scripts/roof-photos-2026-12-10.mjs
// Remote sites need EMDASH_TOKEN and ALLOW_REMOTE=yes (see scripts/lib/api.mjs). Safe to run again.
import {readFile} from 'node:fs/promises';
import {basename} from 'node:path';
import {connect} from './lib/api.mjs';

const {call, list} = await connect();
const projects = JSON.parse(await readFile(new URL('../src/content/projects-defaults.json', import.meta.url), 'utf8'));
// The files with a larger version are the ones whose name no longer ends in "-1".
const wanted = projects.filter((p) => p.division === 'metal-roof' && !/(-1|-Project)\.jpg$/.test(p.image));
const published = await list('/content/projects?status=published');
let updated = 0;
for (const project of wanted) {
  const found = published.find((e) => e.data.division === 'metal-roof' && e.data.title === project.title);
  if (!found) { console.log(`not found: ${project.title}`); continue; }
  const {item} = await call('GET', `/content/projects/${found.id}`);
  if (item.draftRevisionId && item.draftRevisionId !== item.liveRevisionId) {
    throw new Error(`projects/${item.slug} has unpublished changes. Publish or discard them in the admin, then run again.`);
  }
  const form = new FormData();
  form.set('file', new File([await readFile(new URL('../../public' + project.image, import.meta.url))], basename(project.image), {type: 'image/jpeg'}));
  const media = (await call('POST', '/media', {form})).item;
  if (item.data.image?.id === media.id) { console.log(`unchanged ${item.slug}`); continue; }
  const image = {id: media.id, alt: project.title, provider: 'local', width: media.width ?? undefined, height: media.height ?? undefined, meta: {storageKey: media.storageKey}};
  await call('PUT', `/content/projects/${item.id}`, {json: {data: {image}}});
  await call('POST', `/content/projects/${item.id}/publish`, {json: {}});
  console.log(`updated ${item.slug}`);
  updated += 1;
}
console.log(`photos: ${updated} updated of ${wanted.length}`);
