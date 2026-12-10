// Fills a local database with the current site content. Usage: BASE=http://localhost:4322 node scripts/seed-content.mjs
// Creates entries only when they do not exist, so it never overwrites an editor's work.
// After changing seed/seed.json, delete .wrangler and restart the dev server.
import {readFile} from 'node:fs/promises';
import {basename, extname} from 'node:path';
import {connect} from './lib/api.mjs';

const {call} = await connect();

const types = {'.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml'};
// EmDash deduplicates uploads by content, so uploading the same file again returns the first one.
async function image(path, alt) {
  const file = await readFile(new URL('../../public' + path, import.meta.url));
  const form = new FormData();
  form.set('file', new File([file], basename(path), {type: types[extname(path)]}));
  const {item} = await call('POST', '/media', {form});
  return {id: item.id, alt, provider: 'local', width: item.width ?? undefined, height: item.height ?? undefined, meta: {storageKey: item.storageKey}};
}

const read = async (name) => JSON.parse(await readFile(new URL(`../src/content/${name}`, import.meta.url), 'utf8'));
const exists = (collection, slug) => call('GET', `/content/${collection}/${slug}`, {allow404: true});

async function create(collection, slug, data) {
  await call('POST', `/content/${collection}`, {json: {slug, data}});
  await call('POST', `/content/${collection}/${slug}/publish`, {json: {}});
  console.log(`created ${collection}/${slug}`);
}

if (!(await exists('site_settings', 'main'))) await create('site_settings', 'main', await read('site-defaults.json'));

if (!(await exists('page_about', 'about'))) {
  const data = await read('about-defaults.json');
  const alts = {collage_top: 'Roofseal manufacturing facility', collage_bottom: 'Roofseal metal roofing manufacturing', collage_right: 'Roofseal industrial roofing', team_photo: 'Roofseal team'};
  for (const [key, alt] of Object.entries(alts)) data[key] = await image(data[key], alt);
  for (const key of ['cert_logos', 'certificates']) for (const row of data[key]) row.image = await image(row.image, row.alt);
  for (const row of data.milestones) row.image = await image(row.image, `Roofseal in ${row.year}`);
  for (const row of data.esg) row.image = await image(row.image, row.title);
  await create('page_about', 'about', data);
}

// Pages added in the pages-and-projects stage. Same rule: only what is missing is created.
const schema = JSON.parse(await readFile(new URL('../seed/seed.json', import.meta.url), 'utf8'));
const fieldsOf = (collection) => schema.collections.find((c) => c.slug === collection).fields;

// Bundled image paths become media records, wherever the schema says the field is an image.
async function withImages(fields, value, alt) {
  const out = {...value};
  for (const field of fields) {
    const current = out[field.slug];
    if (field.type === 'image' && typeof current === 'string' && current) out[field.slug] = await image(current, alt || field.label);
    if (field.type === 'repeater' && Array.isArray(current)) {
      out[field.slug] = [];
      for (const row of current) {
        out[field.slug].push(await withImages(field.validation.subFields, row, row.label || row.title || row.name || row.alt || row.year || field.label));
      }
    }
  }
  return out;
}
const nonEmpty = (data) => Object.fromEntries(Object.entries(data).filter(([, v]) => v !== ''));

const pages = [
  ['page_home', 'home', 'home-defaults.json'], ['page_why', 'why', 'why-defaults.json'],
  ['page_doors_frames', 'doors-frames', 'doors-frames-defaults.json'], ['page_metal_roofing', 'metal-roofing', 'metal-roofing-defaults.json'],
  ['page_roof_covering', 'roof-covering', 'roof-covering-defaults.json'], ['page_metal_roof_system', 'metal-roof-system', 'metal-roof-system-defaults.json'],
  ['page_privacy', 'privacy', 'privacy-defaults.json'], ['page_terms', 'terms', 'terms-defaults.json'], ['page_careers', 'careers', 'careers-defaults.json'], ['page_contact', 'contact', 'contact-defaults.json'],
];
for (const [collection, slug, file] of pages) {
  if (await exists(collection, slug)) continue;
  await create(collection, slug, await withImages(fieldsOf(collection), await read(file)));
}

const bannerDefaults = await read('banners-defaults.json');
for (const [slug, data] of Object.entries(bannerDefaults)) {
  if (await exists('page_banners', slug)) continue;
  await create('page_banners', slug, await withImages(fieldsOf('page_banners'), nonEmpty(data), data.title));
}

const slugify = (text) => text.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
for (const project of await read('projects-defaults.json')) {
  const slug = slugify(project.title);
  if (await exists('projects', slug)) continue;
  await create('projects', slug, await withImages(fieldsOf('projects'), project, project.title));
}
