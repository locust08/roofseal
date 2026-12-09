import assert from 'node:assert/strict';
import {before, test} from 'node:test';
import {adminCookie, api, base} from './helpers.mjs';

let cookie;
before(async () => { cookie = await adminCookie(); });

// Creates an entry, runs the check, and removes the entry for good.
const made = [];
async function create(collection, data, extra = {}) {
  const {item} = await api(cookie, 'POST', `/content/${collection}`, {slug: `t-${collection}-${made.length}-${Date.now()}`, data, ...extra});
  made.push([collection, item.id]);
  return item;
}
async function cleanup() {
  for (const [collection, id] of made.splice(0).reverse()) {
    await api(cookie, 'DELETE', `/content/${collection}/${id}`);
    await api(cookie, 'DELETE', `/content/${collection}/${id}/permanent`);
  }
}
const publish = (collection, id) => api(cookie, 'POST', `/content/${collection}/${id}/publish`, {});

test('a product links to categories and is listed from the category end', async () => {
  try {
    const category = await create('categories', {title: 'Test category'});
    await publish('categories', category.id);
    const product = await create('products', {title: 'Test product'}, {references: {categories: [category.id]}});
    await publish('products', product.id);
    const listed = await api(cookie, 'GET', `/content/categories/${category.id}/references/product_categories/parents`);
    assert.match(JSON.stringify(listed), new RegExp(product.id));
  } finally { await cleanup(); }
});

const table = {sourceUrl: 'https://www.roofseal.com.my/product/x/', image: '/sites/roofseal/fasteners/x.jpg', imageAlt: 'x', imageWidth: 10, imageHeight: 10, columns: ['A'], rows: [['1']]};

test('an invalid application table is refused', async () => {
  try {
    await assert.rejects(create('products', {title: 'Bad table', application: {columns: []}}), /Application table is not valid/);
    const good = await create('products', {title: 'Good table', application: table});
    await assert.rejects(api(cookie, 'PUT', `/content/products/${good.id}`, {data: {application: {...table, rows: [['1', '2']]}}}), /Application table is not valid/);
  } finally { await cleanup(); }
});

test('a valid application table and an empty one are accepted', async () => {
  try {
    await create('products', {title: 'Good table', application: table});
    await create('products', {title: 'No table', application: null});
  } finally { await cleanup(); }
});

test('all four collections exist and keep drafts private', async () => {
  for (const collection of ['categories', 'products', 'resources', 'careers']) {
    await api(cookie, 'GET', `/content/${collection}`);
    assert.equal((await fetch(`${base}/_emdash/api/content/${collection}`)).status, 401, collection);
  }
});

const pages = {
  page_home: ['hero_cards', 'credentials', 'markers', 'divisions', 'brands'],
  page_why: ['benefits'],
  page_doors_frames: ['categories'],
  page_metal_roofing: [],
  page_roof_covering: [],
  page_metal_roof_system: ['types'],
  page_privacy: ['sections'],
  page_terms: ['sections'],
  page_careers: ['benefits'],
  page_contact: [],
  page_banners: [],
  projects: [],
};

test('every page collection exists, with drafts, revisions, preview and its lists', async () => {
  for (const [collection, lists] of Object.entries(pages)) {
    const {item: info} = await api(cookie, 'GET', `/schema/collections/${collection}?includeFields=true`);
    for (const feature of ['drafts', 'revisions', 'preview']) assert.ok(info.supports.includes(feature), `${collection} ${feature}`);
    for (const list of lists) assert.equal(info.fields.find((f) => f.slug === list)?.type, 'repeater', `${collection}.${list}`);
  }
});

test('a project needs only a title', async () => {
  try {
    await create('projects', {title: 'Test project'});
    await assert.rejects(create('projects', {location: 'Nowhere'}));
  } finally { await cleanup(); }
});

test('page collections keep drafts private', async () => {
  for (const collection of Object.keys(pages)) assert.equal((await fetch(`${base}/_emdash/api/content/${collection}`)).status, 401, collection);
});
