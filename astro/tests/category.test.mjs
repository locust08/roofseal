import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {before, test} from 'node:test';
import {promisify} from 'node:util';
import {adminCookie, api, base, html, live, mainText} from './helpers.mjs';

const content = JSON.parse(readFileSync(new URL('../../.data/migration-source/content.json', import.meta.url), 'utf8'));
let cookie;
before(async () => {
  cookie = await adminCookie();
  await promisify(execFile)('node', ['scripts/migrate.mjs'], {cwd: new URL('..', import.meta.url), env: {...process.env, BASE: base}});
}, {timeout: 900_000});

const main = (body) => body.split('<main')[1]?.split('</main>')[0] ?? '';
const page = async (path) => { const r = await fetch(base + path); assert.equal(r.status, 200, path); return main(await r.text()); };
const publish = (collection, id) => api(cookie, 'POST', `/content/${collection}/${id}/publish`, {});
const unpublish = (collection, id) => api(cookie, 'POST', `/content/${collection}/${id}/unpublish`, {});

for (const {slug, _status} of content.categories) {
  if (_status !== 'published') continue;
  test(`/categories/${slug} reads the same as the live page`, async () => {
    const [ours, theirs] = await Promise.all([html(`/categories/${slug}`), (await fetch(`${live}/categories/${slug}`)).text()]);
    assert.equal(mainText(ours), mainText(theirs));
  });
}

test('supporting content and the insulation layout', async () => {
  for (const [slug, phrases] of [
    ['glass-wool-insulation-supplier-malaysia', ['Thermal Comfort', 'Ecowool Classic Blanket', 'Ecowool Brownie Blanket']],
    ['rain-gutter-systems-malaysia', ['customized sizes, lengths and colours']],
  ]) {
    const body = await page('/categories/' + slug);
    for (const phrase of phrases) assert.ok(body.includes(phrase), slug + ': ' + phrase);
    assert.ok(body.includes('href="/contact-us"'));
  }
  const parent = await page('/categories/insulation');
  assert.ok(!parent.includes('href="/products/glasswool-insulation"'));
  assert.ok(parent.includes('aria-label="Roof insulation information"'));
  assert.ok((await page('/categories/glass-wool-insulation-supplier-malaysia')).includes('href="/products/glasswool-insulation-2"'));
});

test('a draft or unknown category is 404', async () => {
  const draft = content.categories.find((c) => c._status === 'draft').slug;
  assert.equal((await fetch(`${base}/categories/${draft}`)).status, 404);
  assert.equal((await fetch(`${base}/categories/no-such`)).status, 404);
});

test('draft products and subcategories are not listed', async () => {
  const check = async (collection, slug, path, href) => {
    assert.ok((await page(path)).includes(`href="${href}"`), href);
    await unpublish(collection, slug);
    try { assert.ok(!(await page(path)).includes(`href="${href}"`), href + ' still listed'); } finally { await publish(collection, slug); }
  };
  await check('products', 'glasswool-insulation-2', '/categories/glass-wool-insulation-supplier-malaysia', '/products/glasswool-insulation-2');
  await check('categories', 'rockwool-insulation-supplier-malaysia', '/categories/insulation', '/categories/rockwool-insulation-supplier-malaysia');
});

test('a category lists more products than one page of references', async () => {
  const {item: category} = await api(cookie, 'POST', '/content/categories', {slug: `big-${Date.now()}`, data: {title: 'Big category'}});
  const ids = [];
  try {
    await publish('categories', category.id);
    for (let i = 0; i < 105; i++) {
      const {item} = await api(cookie, 'POST', '/content/products', {slug: `${category.slug}-${i}`, data: {title: `Item ${i}`}, references: {categories: [category.id]}});
      ids.push(item.id);
      await publish('products', item.id);
    }
    const body = await page(`/categories/${category.slug}`);
    assert.equal(new Set(body.match(new RegExp(`href="/products/${category.slug}-\\d+"`, 'g'))).size, 105);
  } finally {
    for (const [collection, id] of [...ids.map((id) => ['products', id]), ['categories', category.id]]) {
      await api(cookie, 'DELETE', `/content/${collection}/${id}`);
      await api(cookie, 'DELETE', `/content/${collection}/${id}/permanent`);
    }
  }
}, {timeout: 900_000});

test('supporting columns and the call to action come from the CMS', async () => {
  const change = async (path, data, check) => {
    const before = (await api(cookie, 'GET', path)).item.data;
    await api(cookie, 'PUT', path, {data});
    await api(cookie, 'POST', `${path}/publish`, {});
    try { await check(); } finally {
      await api(cookie, 'PUT', path, {data: Object.fromEntries(Object.keys(data).map((k) => [k, before[k] ?? null]))});
      await api(cookie, 'POST', `${path}/publish`, {});
    }
  };
  const columns = [{heading: 'CHANGED *HEADING*', body: 'Changed body'}];
  await change('/content/categories/skylights', {info_columns: columns}, async () => assert.match(await page('/categories/skylights'), /Changed body/));
  await change('/content/site_settings/main', {cta_button: 'Talk to us'}, async () => assert.match(await page('/categories/skylights'), /Talk to us/));
});

test('unpublishing and republishing keeps links made from the other end', async () => {
  const stamp = `keep-${Date.now()}`;
  const make = async (collection, body) => (await api(cookie, 'POST', `/content/${collection}`, body)).item;
  const category = await make('categories', {slug: stamp, data: {title: 'Keep'}});
  await publish('categories', category.id);
  const product = await make('products', {slug: `${stamp}-p`, data: {title: 'Kept product'}, references: {categories: [category.id]}});
  try {
    await publish('products', product.id);
    await unpublish('categories', category.id);
    await publish('categories', category.id);
    assert.ok((await page(`/categories/${category.slug}`)).includes(`href="/products/${product.slug}"`), 'the product link was lost');
  } finally {
    for (const [collection, id] of [['products', product.id], ['categories', category.id]]) {
      await api(cookie, 'DELETE', `/content/${collection}/${id}`);
      await api(cookie, 'DELETE', `/content/${collection}/${id}/permanent`);
    }
  }
});

test('restoring an older category revision keeps its products and subcategories', async () => {
  const stamp = `restore-${Date.now()}`;
  const make = async (collection, body) => (await api(cookie, 'POST', `/content/${collection}`, body)).item;
  const category = await make('categories', {slug: stamp, data: {title: 'Restore', description: 'first'}});
  await publish('categories', category.id);
  const product = await make('products', {slug: `${stamp}-p`, data: {title: 'Kept product'}, references: {categories: [category.id]}});
  const child = await make('categories', {slug: `${stamp}-c`, data: {title: 'Kept child'}, references: {parent: [category.id]}});
  try {
    await publish('products', product.id);
    await publish('categories', child.id);
    const {items} = await api(cookie, 'GET', `/content/categories/${category.id}/revisions`);
    await api(cookie, 'PUT', `/content/categories/${category.id}`, {data: {description: 'second'}});
    await publish('categories', category.id);
    await api(cookie, 'POST', `/revisions/${items.at(-1).id}/restore`, {});
    await publish('categories', category.id);
    const body = await page(`/categories/${category.slug}`);
    assert.ok(body.includes('first'), 'the text was not restored');
    assert.ok(body.includes(`href="/products/${product.slug}"`), 'the product link was lost');
    assert.ok(body.includes(`href="/categories/${child.slug}"`), 'the subcategory was lost');
  } finally {
    for (const [collection, id] of [['products', product.id], ['categories', child.id], ['categories', category.id]]) {
      await api(cookie, 'DELETE', `/content/${collection}/${id}`);
      await api(cookie, 'DELETE', `/content/${collection}/${id}/permanent`);
    }
  }
});
