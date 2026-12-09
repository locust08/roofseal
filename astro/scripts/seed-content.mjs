// Fills a local database with the current site content. Usage: BASE=http://localhost:4322 node scripts/seed-content.mjs
// Creates entries only when they do not exist, so it never overwrites an editor's work.
// After changing seed/seed.json, delete .wrangler and restart the dev server.
import {readFile} from 'node:fs/promises';
import {basename, extname} from 'node:path';

const base = process.env.BASE ?? 'http://localhost:4322';
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname)) throw new Error('Local sites only: this script uses the development sign-in.');

// First-time setup applies the seed; run it only on an empty database, because applying the seed again resets every menu.
const devBypass = (path) => fetch(base + path + '?redirect=/x', {redirect: 'manual'});
let signIn = await devBypass('/_emdash/api/auth/dev-bypass');
if (signIn.status === 409) signIn = await devBypass('/_emdash/api/setup/dev-bypass');
const cookie = signIn.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const headers = {cookie, origin: base, 'X-EmDash-Request': '1'};

async function call(method, path, {json, form, allow404} = {}) {
  const r = await fetch(base + '/_emdash/api' + path, {
    method,
    headers: json ? {...headers, 'content-type': 'application/json'} : headers,
    body: form ?? (json && JSON.stringify(json)),
  });
  if (allow404 && r.status === 404) return null;
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${JSON.stringify(body).slice(0, 300)}`);
  return body.data;
}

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
