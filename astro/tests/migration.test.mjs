import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {before, test} from 'node:test';
import {promisify} from 'node:util';
import {adminCookie, api, base, listAll} from './helpers.mjs';
import {readSource} from '../scripts/lib/source.mjs';

const source = new URL('../../.data/migration-source/', import.meta.url);
const content = readSource();
const cwd = new URL('..', import.meta.url);
const migrate = () => promisify(execFile)('node', ['scripts/migrate.mjs'], {cwd, env: {...process.env, BASE: base}});

let cookie;
const byId = (table) => new Map(content[table].map((row) => [row.id, row]));
const rows = (table, key, id) => content[table].filter((row) => row[key] === id).sort((a, b) => (a._order ?? a.order) - (b._order ?? b.order));
const list = (path) => listAll(cookie, path);
const entries = async (collection) => new Map((await list(`/content/${collection}`)).map((item) => [item.slug, item]));
// `end` is "children" or "parents"; the response uses the same name.
async function linked(collection, id, relation, end) {
  const items = [];
  for (let cursor; ;) {
    const page = await api(cookie, 'GET', `/content/${collection}/${id}/references/${relation}/${end}?limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`);
    items.push(...page[end]);
    if (!(cursor = page.nextCursor)) return items;
  }
}
const entry = async (collection, slug) => (await api(cookie, 'GET', `/content/${collection}/${slug}`)).item;

before(async () => {
  cookie = await adminCookie();
  await migrate();
}, {timeout: 900_000});

for (const collection of ['categories', 'products']) {
  test(`${collection} keep slug, title, order and status`, async () => {
    const moved = await entries(collection);
    for (const row of content[collection]) {
      const item = moved.get(row.slug);
      assert.ok(item, row.slug);
      assert.equal(item.status, row._status, row.slug);
      assert.equal(item.data.title, row.title ?? row.name, row.slug);
      assert.equal(item.data.display_order, row.display_order, row.slug);
    }
  });
}

test('category tree, product categories and related products match the source', async () => {
  const categories = await entries('categories'), products = await entries('products');
  const category = byId('categories'), product = byId('products');
  for (const row of content.categories) {
    const parents = await linked('categories', categories.get(row.slug).id, 'category_tree', 'parents');
    assert.deepEqual(parents.map((p) => p.slug), row.parent_id ? [category.get(row.parent_id).slug] : [], row.slug);
  }
  for (const row of content.products) {
    const rels = rows('products_rels', 'parent_id', row.id);
    const id = products.get(row.slug).id;
    assert.deepEqual((await linked('products', id, 'product_categories', 'children')).map((c) => c.slug),
      rels.filter((r) => r.path === 'categories').map((r) => category.get(r.categories_id).slug), row.slug + ' categories');
    assert.deepEqual((await linked('products', id, 'related_products', 'children')).map((p) => p.slug),
      rels.filter((r) => r.path === 'relatedProducts').map((r) => product.get(r.products_id).slug), row.slug + ' related');
  }
}, {timeout: 600_000});

test('gallery order, alt text, features and files are preserved', async () => {
  const media = byId('media');
  const galleries = (row) => rows('products_rels', 'parent_id', row.id).filter((r) => r.path === 'gallery').map((r) => media.get(r.media_id));
  const largest = [...content.products].sort((a, b) => galleries(b).length - galleries(a).length)[0];
  const moved = await entry('products', largest.slug);
  assert.deepEqual(moved.data.gallery.map((row) => row.image.alt), galleries(largest).map((m) => m.alt));
  const withFeatures = content.products.find((p) => rows('products_features', '_parent_id', p.id).length);
  assert.deepEqual((await entry('products', withFeatures.slug)).data.features.map((f) => f.text), rows('products_features', '_parent_id', withFeatures.id).map((f) => f.text));
  const withCatalogue = content.products.find((p) => p.catalogue_id);
  const file = (await entry('products', withCatalogue.slug)).data.catalogue;
  assert.equal((await fetch(`${base}/_emdash/api/media/file/${file.meta.storageKey}`)).status, 200);
});

test('category cards use the images the site shows, and code-held copy moves across', async () => {
  const code = JSON.parse(readFileSync(new URL('../src/content/catalogue-code-content.json', import.meta.url), 'utf8'));
  for (const [slug, path] of Object.entries(code.categoryCards)) {
    const {data} = await entry('categories', slug);
    const shown = await (await fetch(`${base}/_emdash/api/media/file/${data.card_image.meta.storageKey}`)).arrayBuffer();
    assert.equal(shown.byteLength, readFileSync(new URL('../../public' + path, import.meta.url)).length, slug);
  }
  assert.equal((await entry('categories', 'insulation')).data.info_columns.length, 2);
  assert.match((await entry('products', 'polycarbonate-roofing-sheets')).data.more_title, /Polycarbonate/);
});

test('old media addresses redirect to the same file', async () => {
  const row = content.media.find((m) => m.sizes_card_filename && m.sizes_card_filename !== m.filename);
  const original = readFileSync(new URL(`media/${row.filename}`, source));
  for (const name of [row.filename, row.sizes_card_filename]) {
    const r = await fetch(`${base}/api/media/file/${encodeURIComponent(name)}`, {redirect: 'manual'});
    assert.equal(r.status, 301, name);
    const target = await fetch(new URL(r.headers.get('location'), base));
    assert.equal(target.status, 200, name);
    assert.equal((await target.arrayBuffer()).byteLength, original.length, name);
  }
});

test('a second run changes nothing and keeps an edit', async () => {
  const slug = content.products.find((p) => p._status === 'published').slug;
  const before = (await entry('products', slug)).data.title;
  const count = async () => [(await list('/content/products')).length, (await list('/media')).length, (await list('/redirects')).length];
  const counts = await count();
  await api(cookie, 'PUT', `/content/products/${slug}`, {data: {title: 'Edited by an editor'}});
  await api(cookie, 'POST', `/content/products/${slug}/publish`, {});
  try {
    await migrate();
    assert.equal((await entry('products', slug)).data.title, 'Edited by an editor');
    assert.deepEqual(await count(), counts);
  } finally {
    await api(cookie, 'PUT', `/content/products/${slug}`, {data: {title: before}});
    await api(cookie, 'POST', `/content/products/${slug}/publish`, {});
  }
}, {timeout: 600_000});

test('resources and careers keep status, type, category and files', async () => {
  const resources = await entries('resources'), careers = await entries('careers');
  const media = byId('media');
  for (const row of content.resources) {
    const item = resources.get(row.slug);
    assert.ok(item, row.slug);
    assert.deepEqual([item.status, item.data.type, item.data.post_category ?? null], [row._status, row.type, row.post_category ?? null], row.slug);
    assert.equal(item.data.file?.filename ?? null, row.file_id ? media.get(row.file_id).filename : null, row.slug + ' file');
  }
  for (const row of content.careers) {
    const item = careers.get(row.slug);
    assert.deepEqual([item?.status, item?.data.responsibilities, item?.data.display_order], [row._status, row.responsibilities, row.display_order], row.slug);
  }
}, {timeout: 600_000});

test('the converted article text equals the source text', async () => {
  const resources = await entries('resources');
  const words = (node) => (node.text ?? '') + (node.children ?? []).map(words).join('');
  for (const row of content.resources.filter((r) => r.content)) {
    const {data} = (await api(cookie, 'GET', `/content/resources/${resources.get(row.slug).id}`)).item;
    assert.equal((data.content ?? []).map((b) => b.children.map((c) => c.text).join('')).join(''), words(JSON.parse(row.content).root), row.slug);
  }
}, {timeout: 600_000});

test('attachments, images, materials and product links keep their order', async () => {
  const resources = await entries('resources');
  const media = byId('media'), product = byId('products');
  for (const row of content.resources) {
    const rels = rows('resources_rels', 'parent_id', row.id);
    const materials = rows('resources_materials', '_parent_id', row.id);
    if (!rels.length && !materials.length) continue;
    const {id} = resources.get(row.slug);
    const {data} = (await api(cookie, 'GET', `/content/resources/${id}`)).item;
    const of = (path) => rels.filter((r) => r.path === path);
    assert.deepEqual((data.attachments ?? []).map((b) => b.file.filename), of('attachments').map((r) => media.get(r.media_id).filename), row.slug + ' attachments');
    assert.deepEqual((data.images ?? []).map((i) => i.image.alt), of('images').map((r) => media.get(r.media_id).alt), row.slug + ' images');
    assert.deepEqual((data.materials ?? []).map((m) => m.name), materials.map((m) => m.name), row.slug + ' materials');
    assert.deepEqual((await linked('resources', id, 'resource_products', 'children')).map((p) => p.slug), of('products').map((r) => product.get(r.products_id).slug), row.slug + ' products');
  }
}, {timeout: 600_000});

test('attached files keep their alt text', async () => {
  const media = byId('media');
  const library = new Map((await list('/media')).map((item) => [item.filename, item]));
  const resources = await entries('resources');
  for (const row of content.resources) {
    const attachments = rows('resources_rels', 'parent_id', row.id).filter((r) => r.path === 'attachments');
    if (!attachments.length) continue;
    const {data} = (await api(cookie, 'GET', `/content/resources/${resources.get(row.slug).id}`)).item;
    assert.deepEqual(data.attachments.map((b) => b.label), attachments.map((r) => media.get(r.media_id).alt), row.slug);
  }
  const pdf = content.media.find((m) => m.mime_type === 'application/pdf' && m.alt);
  assert.ok(library.get(pdf.filename)?.alt, 'media library alt text');
}, {timeout: 600_000});
