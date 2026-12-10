// Applies the content part of BugHerd tasks 95-111 to a site that already has its content.
// Usage: BASE=http://localhost:4322 node scripts/bugherd-2026-12-10.mjs
// Remote sites need EMDASH_TOKEN and ALLOW_REMOTE=yes (see scripts/lib/api.mjs).
// Safe to run again: it changes only what still differs, and it unpublishes rather than deletes.
import {readFile} from 'node:fs/promises';
import {basename, extname} from 'node:path';
import {connect} from './lib/api.mjs';

const {call, list} = await connect();
const read = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const [seed, home, about, site, projects] = await Promise.all(
  ['../seed/seed.json', ...['home', 'about', 'site', 'projects'].map((name) => `../src/content/${name}-defaults.json`)].map(read),
);

const types = {'.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp'};
// EmDash deduplicates uploads by content, so a second run gets the same media record back.
async function image(path, alt) {
  const file = await readFile(new URL('../../public' + path, import.meta.url));
  const form = new FormData();
  form.set('file', new File([file], basename(path), {type: types[extname(path)]}));
  const {item} = await call('POST', '/media', {form});
  return {id: item.id, alt, provider: 'local', width: item.width ?? undefined, height: item.height ?? undefined, meta: {storageKey: item.storageKey}};
}

// 1. New fields on collections that already exist.
for (const slug of ['site_settings', 'projects']) {
  const have = await call('GET', `/schema/collections/${slug}/fields`);
  const names = new Set((have.items ?? have.fields).map((field) => field.slug));
  for (const field of seed.collections.find((c) => c.slug === slug).fields) {
    if (names.has(field.slug)) continue;
    await call('POST', `/schema/collections/${slug}/fields`, {json: field});
    console.log(`added field ${slug}.${field.slug}`);
  }
}

// Writes only the keys that differ, then publishes. Stops rather than publish somebody's unfinished draft.
async function update(collection, slug, change) {
  const {item} = await call('GET', `/content/${collection}/${slug}`);
  if (item.draftRevisionId && item.draftRevisionId !== item.liveRevisionId) {
    throw new Error(`${collection}/${slug} has unpublished changes. Publish or discard them in the admin, then run again.`);
  }
  const data = await change(item.data);
  const differing = Object.fromEntries(Object.entries(data).filter(([key, value]) => !same(item.data[key], value)));
  if (!Object.keys(differing).length) return console.log(`unchanged ${collection}/${slug}`);
  await call('PUT', `/content/${collection}/${slug}`, {json: {data: differing}});
  await call('POST', `/content/${collection}/${slug}/publish`, {json: {}});
  console.log(`updated ${collection}/${slug}: ${Object.keys(differing).join(', ')}`);
}

// An image counts as the same when it points at the same media record.
const plain = (value) => {
  if (Array.isArray(value)) return value.map(plain);
  if (value && typeof value === 'object') {
    if (value.id && (value.provider || value.meta)) return value.id;
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, plain(value[key])]));
  }
  return value ?? null;
};
const same = (a, b) => JSON.stringify(plain(a)) === JSON.stringify(plain(b));

// 2. Site settings: footer line, WhatsApp contacts, testimonials.
await update('site_settings', 'main', () => Object.fromEntries(
  ['copyright', 'whatsapp_contacts', 'whatsapp_message', 'testimonials_heading', 'testimonials_text', 'testimonials'].map((key) => [key, site[key]]),
));

// 3. Home images. Only the named rows change; the others stay as the editor left them.
await update('page_home', 'home', async (data) => {
  const rows = (key) => structuredClone(data[key]);
  const heroCards = rows('hero_cards');
  const divisions = rows('divisions');
  const brands = rows('brands');
  heroCards[1].image = await image(home.hero_cards[1].image, home.hero_cards[1].label);
  divisions[1].image = await image(home.divisions[1].image, home.divisions[1].title);
  divisions[1].hover_image = await image(home.divisions[1].hover_image, home.divisions[1].title);
  brands[2].image = await image(home.brands[2].image, home.brands[2].name);
  brands[3].image = await image(home.brands[3].image, home.brands[3].name);
  return {hero_cards: heroCards, divisions, brands};
});

// 4. About: the second certificate and the milestones.
await update('page_about', 'about', async (data) => {
  const certificates = structuredClone(data.certificates);
  certificates[1].image = await image(about.certificates[1].image, certificates[1].alt);
  const milestones = [];
  for (const [index, row] of about.milestones.entries()) {
    // The first three keep the photographs already on the site.
    const kept = index < 3 ? data.milestones[index]?.image : undefined;
    milestones.push({...row, image: kept ?? await image(row.image, `Roofseal ${row.year}`)});
  }
  return {certificates, milestones};
});

// 5. The Skylights category card and banner.
await update('categories', 'skylights', async () => ({
  card_image: await image('/sites/roofseal/bugherd/card-skylights.png', 'Skylights'),
  banner_image: await image('/sites/roofseal/bugherd/banner-skylights.webp', 'Skylights'),
}));

// 6. Of the two Glasswool catalogues, unpublish the shorter one: the longer file contains it.
const glasswool = (await list('/content/resources?status=published')).filter((r) => r.data.title === 'Glasswool Insulation Catalogue');
if (glasswool.length === 2) {
  const sized = await Promise.all(glasswool.map(async (r) => ({r, size: (await call('GET', `/media/${r.data.file.id}`)).item.size})));
  sized.sort((a, b) => a.size - b.size);
  await call('POST', `/content/resources/${sized[0].r.id}/unpublish`, {json: {}});
  console.log(`unpublished resources/${sized[0].r.slug} (${sized[0].size} bytes)`);
} else console.log(`Glasswool catalogues published: ${glasswool.length}, nothing to do`);

// 7. The Metal Doors & Frame project list from the client's PDF.
const slugify = (text) => text.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const wanted = new Map(projects.filter((p) => p.division === 'metal-doors-frames').map((p) => [slugify(p.title), p]));
let created = 0;
for (const [slug, project] of wanted) {
  if (await call('GET', `/content/projects/${slug}`, {allow404: true})) continue;
  const data = {...project};
  if (data.image) data.image = await image(data.image, data.title);
  if (!data.location) delete data.location;
  await call('POST', '/content/projects', {json: {slug, data}});
  await call('POST', `/content/projects/${slug}/publish`, {json: {}});
  created += 1;
}
let removed = 0;
for (const entry of await list('/content/projects?status=published')) {
  if (entry.data.division !== 'metal-doors-frames' || wanted.has(entry.slug)) continue;
  await call('POST', `/content/projects/${entry.id}/unpublish`, {json: {}});
  console.log(`unpublished projects/${entry.slug}`);
  removed += 1;
}
console.log(`projects: ${created} created, ${removed} unpublished`);
