import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {before, test} from 'node:test';
import {promisify} from 'node:util';
import {adminCookie, api, base, html, live, mainText} from './helpers.mjs';

let cookie;
before(async () => {
  cookie = await adminCookie();
  await promisify(execFile)('node', ['scripts/migrate.mjs'], {cwd: new URL('..', import.meta.url), env: {...process.env, BASE: base}});
}, {timeout: 900_000});

const main = (body) => body.split('<main')[1]?.split('</main>')[0] ?? '';
const entry = async (slug) => (await api(cookie, 'GET', `/content/products/${slug}`)).item;
const publish = (slug) => api(cookie, 'POST', `/content/products/${slug}/publish`, {});

for (const slug of ['clip-fixing-ds-525-ph', 'polycarbonate-roofing-sheets', 'sealframe-customisable-metal-door-frames', 'metal-gutter-system']) {
  test(`${slug} reads the same as the live page`, async () => {
    const [ours, theirs] = await Promise.all([html(`/products/${slug}`), (await fetch(`${live}/products/${slug}`)).text()]);
    assert.equal(mainText(ours), mainText(theirs));
  });
}

test('all five fastener pages render their application tables and diagrams', async () => {
  const seeds = JSON.parse(readFileSync(new URL('../../data/roofseal-fastener-applications.json', import.meta.url), 'utf8'));
  const escape = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  for (const seed of seeds) {
    const body = main(await html(`/products/${seed.slug}`));
    assert.ok(body.includes('aria-label="More Information"') && body.includes('<table'), seed.slug);
    for (const text of [...seed.applicationInformation.columns, ...seed.applicationInformation.rows.flat()]) assert.ok(body.includes(escape(text)), seed.slug + ': ' + text);
    const image = await fetch(base + seed.applicationInformation.image);
    assert.match(image.headers.get('content-type') || '', /image\/jpeg/);
  }
});

test('a draft or unknown product is 404, and its preview link shows it', async () => {
  const draft = (await api(cookie, 'GET', '/content/products?status=draft&limit=1')).items[0];
  assert.equal((await fetch(`${base}/products/${draft.slug}`)).status, 404);
  assert.equal((await fetch(`${base}/products/no-such-product`)).status, 404);
  const {url} = await api(cookie, 'POST', `/content/products/${draft.id}/preview-url`, {});
  assert.ok(mainText(await html(url)).includes(draft.data.title.replace(/\s+/g, '').replaceAll('&', '&amp;')), url);
});

test('a draft related product is not listed', async () => {
  const slug = 'polycarbonate-roofing-sheets';
  const {id} = await entry(slug);
  const {children} = await api(cookie, 'GET', `/content/products/${id}/references/related_products/children`);
  const other = children[0];
  assert.ok(other, 'expected a related product');
  assert.ok(main(await html(`/products/${slug}`)).includes(`href="/products/${other.slug}"`));
  await api(cookie, 'POST', `/content/products/${other.slug}/unpublish`, {});
  try {
    assert.ok(!main(await html(`/products/${slug}`)).includes(`href="/products/${other.slug}"`));
  } finally { await publish(other.slug); }
});

test('a product with no image, category, gallery or table still renders', async () => {
  const {item} = await api(cookie, 'POST', '/content/products', {slug: `bare-${Date.now()}`, data: {title: 'Bare product'}});
  await publish(item.id);
  try {
    const r = await fetch(`${base}/products/${item.slug}`);
    assert.equal(r.status, 200);
    const body = main(await r.text());
    assert.match(body, /Product image awaiting approval/);
    assert.doesNotMatch(body, /src=""|More Information/);
  } finally {
    await api(cookie, 'DELETE', `/content/products/${item.id}`);
    await api(cookie, 'DELETE', `/content/products/${item.id}/permanent`);
  }
});

test('an editor sees stored strings on title and More Information', async () => {
  const body = main(await html('/products/polycarbonate-roofing-sheets', {cookie: cookie + '; emdash-edit-mode=true'}));
  const found = [...body.matchAll(/<(h1|h2|p|span)\b[^>]*data-emdash-ref="[^"]*&quot;field&quot;:&quot;(\w+)&quot;[^"]*"[^>]*>([\s\S]*?)<\/\1>/g)];
  const fields = found.map(([, , field]) => field);
  for (const field of ['title', 'more_title', 'more_body', 'more_contact_after']) assert.ok(fields.includes(field), field);
  for (const [, , field, inner] of found) assert.doesNotMatch(inner.replace(/<!--[\s\S]*?-->/g, ''), /</, field);
  assert.doesNotMatch(await html('/products/polycarbonate-roofing-sheets'), /data-emdash-ref/);
});
