// Moves .data/migration-source/ (see export-source.mjs) into a local EmDash site.
//   BASE=http://localhost:4322 node scripts/migrate.mjs
// Creates what is missing and never changes what is there. If a run stops half way,
// start again on an empty database.
import {readFile} from 'node:fs/promises';
import {basename, extname} from 'node:path';
import {connect} from './lib/api.mjs';
import {toPortableText} from './lib/lexical.mjs';

const source = new URL('../../.data/migration-source/', import.meta.url);
const content = JSON.parse(await readFile(new URL('content.json', source), 'utf8'));
const code = JSON.parse(await readFile(new URL('../src/content/catalogue-code-content.json', import.meta.url), 'utf8'));
// Convert all rich text first, so unsupported content stops the run before anything is written.
const richText = new Map(content.resources.map((row) => [row.id, toPortableText(row.content ? JSON.parse(row.content) : null, `resources/${row.slug}`)]));
const {call, list} = await connect();

const types = {'.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.pdf': 'application/pdf'};
const filled = (data) => Object.fromEntries(Object.entries(data).filter(([, v]) => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)));
const rows = (table, key, id) => content[table].filter((row) => row[key] === id).sort((a, b) => (a._order ?? a.order) - (b._order ?? b.order));

// EmDash deduplicates uploads by content, so uploading the same file again returns the first one.
async function upload(url, name, {width, height} = {}) {
  const form = new FormData();
  form.set('file', new File([await readFile(url)], name, {type: types[extname(name).toLowerCase()]}));
  if (width && height) { form.set('width', String(width)); form.set('height', String(height)); }
  return (await call('POST', '/media', {form})).item;
}

const media = new Map();
for (const row of content.media) {
  const item = await upload(new URL(`media/${encodeURIComponent(row.filename)}`, source), row.filename, row);
  if (row.alt && !item.alt) await call('PUT', `/media/${item.id}`, {json: {alt: row.alt}});
  media.set(row.id, {...row, item});
}
const imageValue = (item, alt) => filled({id: item.id, provider: 'local', alt, width: item.width, height: item.height, meta: {storageKey: item.storageKey}});
const image = (id) => (id ? imageValue(media.get(id).item, media.get(id).alt) : undefined);
const file = (id) => {
  if (!id) return undefined;
  const {item, filename, mime_type: mimeType} = media.get(id);
  return {id: item.id, provider: 'local', filename, mimeType, size: item.size, meta: {storageKey: item.storageKey}};
};
const bundled = async (path, alt) => (path ? imageValue(await upload(new URL('../../public' + path, import.meta.url), basename(path)), alt) : undefined);

/** Slug to entry id for a collection, creating missing entries as drafts. */
async function create(collection, records, build) {
  const existing = new Map((await list(`/content/${collection}`)).map((item) => [item.slug, item.id]));
  const created = new Set();
  for (const row of records) {
    if (existing.has(row.slug)) continue;
    const {data, references} = await build(row);
    // The creation date is kept: it orders entries that share a display order.
    const {item} = await call('POST', `/content/${collection}`, {json: {slug: row.slug, data: filled(data), references, createdAt: row.created_at}});
    existing.set(row.slug, item.id);
    created.add(row.slug);
  }
  return {ids: existing, created};
}
async function publish(collection, records, {ids, created}) {
  for (const row of records) {
    if (created.has(row.slug) && row._status === 'published') await call('POST', `/content/${collection}/${ids.get(row.slug)}/publish`, {json: {publishedAt: row.created_at}});
  }
}
const link = (collection, id, references) => call('PUT', `/content/${collection}/${id}`, {json: {references}});

const categories = await create('categories', content.categories, async (row) => {
  const info = code.categoryInfo[row.slug];
  return {data: {
    title: row.name, division: row.division, display_order: row.display_order, heading: row.heading, description: row.description,
    card_image: code.categoryCards[row.slug] ? await bundled(code.categoryCards[row.slug], row.name) : image(row.image_id),
    banner_image: await bundled(code.banners[row.name], row.name),
    faqs: rows('categories_faqs', '_parent_id', row.id).map((f) => filled({question: f.question, answer: f.answer, group: f.group})),
    info_columns: info?.columns.map(filled),
    info_image: await bundled(info?.image, info?.imageAlt),
    seo_title: row.seo_title, seo_description: row.seo_description, editorial_notes: row.editorial_notes, source_url: row.source_url,
  }};
});
const categoryId = new Map(content.categories.map((row) => [row.id, categories.ids.get(row.slug)]));
for (const row of content.categories) {
  if (row.parent_id && categories.created.has(row.slug)) await link('categories', categoryId.get(row.id), {parent: [categoryId.get(row.parent_id)]});
}
await publish('categories', content.categories, categories);

const productRels = (id, path) => rows('products_rels', 'parent_id', id).filter((r) => r.path === path);
const products = await create('products', content.products, async (row) => {
  const more = code.productMore[row.slug];
  return {
    data: {
      title: row.title, sku: row.sku, display_order: row.display_order, description: row.description,
      features: rows('products_features', '_parent_id', row.id).map((f) => ({text: f.text})),
      card_image: image(row.card_image_id),
      gallery: productRels(row.id, 'gallery').map((r) => ({image: image(r.media_id)})),
      catalogue: file(row.catalogue_id),
      specifications: rows('products_specifications', '_parent_id', row.id).map((s) => ({label: s.label, value: s.value})),
      application: row.application_information ? JSON.parse(row.application_information) : null,
      more_title: more?.title, more_body: more?.body, more_contact_after: more?.contact_after,
      seo_title: row.seo_title, seo_description: row.seo_description, editorial_notes: row.editorial_notes, source_url: row.source_url,
    },
    references: {categories: productRels(row.id, 'categories').map((r) => categoryId.get(r.categories_id))},
  };
});
const productId = new Map(content.products.map((row) => [row.id, products.ids.get(row.slug)]));
for (const row of content.products) {
  const related = productRels(row.id, 'relatedProducts').map((r) => productId.get(r.products_id));
  if (related.length && products.created.has(row.slug)) await link('products', productId.get(row.id), {related});
}
await publish('products', content.products, products);

const resourceRels = (id, path) => rows('resources_rels', 'parent_id', id).filter((r) => r.path === path);
const resources = await create('resources', content.resources, async (row) => ({
  data: {
    title: row.title, type: row.type, post_category: row.post_category, excerpt: row.excerpt, content: richText.get(row.id),
    file: file(row.file_id), cover_image: image(row.cover_image_id),
    images: resourceRels(row.id, 'images').map((r) => ({image: image(r.media_id)})),
    attachments: resourceRels(row.id, 'attachments').map((r, index) => ({_type: 'attachment', _version: 1, _key: `a${index + 1}`, file: file(r.media_id), label: media.get(r.media_id).alt})),
    materials: rows('resources_materials', '_parent_id', row.id).map((m) => filled({name: m.name, coating_mass: m.coating_mass, warranty: m.warranty})),
    seo_title: row.seo_title, seo_description: row.seo_description, editorial_notes: row.editorial_notes, source_url: row.source_url,
  },
  references: {products: resourceRels(row.id, 'products').map((r) => productId.get(r.products_id))},
}));
await publish('resources', content.resources, resources);

const careers = await create('careers', content.careers, async (row) => ({data: {
  title: row.title, is_placeholder: Boolean(row.is_placeholder), department: row.department, location: row.location, employment_type: row.employment_type,
  summary: row.summary, description: row.description, responsibilities: row.responsibilities, requirements: row.requirements,
  display_order: row.display_order, editorial_notes: row.editorial_notes,
}}));
await publish('careers', content.careers, careers);

// Old media addresses, including the resized names, keep working.
const redirects = new Set((await list('/redirects')).map((r) => r.source));
let wanted = 0;
for (const {item, filename, sizes_card_filename, sizes_large_filename} of media.values()) {
  for (const name of new Set([filename, sizes_card_filename, sizes_large_filename].filter(Boolean))) {
    const from = `/api/media/file/${encodeURIComponent(name)}`;
    wanted++;
    if (redirects.has(from)) continue;
    await call('POST', '/redirects', {json: {source: from, destination: `/_emdash/api/media/file/${item.storageKey}`, type: 301}});
    redirects.add(from);
  }
}

// Report, and fail on any difference from the source.
const report = {};
let wrong = 0;
for (const collection of ['categories', 'products', 'resources', 'careers']) {
  const moved = new Map((await list(`/content/${collection}`)).map((item) => [item.slug, item]));
  const count = (status) => [content[collection].filter((r) => r._status === status).length, content[collection].filter((r) => moved.get(r.slug)?.status === status).length];
  const [published, publishedMoved] = count('published'), [draft, draftMoved] = count('draft');
  wrong += Number(published !== publishedMoved || draft !== draftMoved);
  report[collection] = {published, 'published moved': publishedMoved, draft, 'draft moved': draftMoved};
}
console.table(report);
console.log(`media: ${content.media.length} records, ${new Set([...media.values()].map((m) => m.item.id)).size} distinct files; redirects: ${wanted}`);
if (content.pendingDrafts && Object.values(content.pendingDrafts).some((slugs) => slugs.length)) console.log('Unpublished changes not moved:', content.pendingDrafts);
if (wrong) { console.error('Counts differ from the source.'); process.exit(1); }
