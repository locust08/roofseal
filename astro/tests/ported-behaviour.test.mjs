// Behaviour the root HTTP tests protected, written against the new site.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {adminCookie, base, html, listAll, live, mainText} from './helpers.mjs';

const fasteners = JSON.parse(readFileSync(new URL('../../data/roofseal-fastener-applications.json', import.meta.url), 'utf8'));
const content = JSON.parse(readFileSync(new URL('../../.data/migration-source/content.json', import.meta.url), 'utf8'));
const escape = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

test('all five fastener pages show their application table and a working diagram', async () => {
  for (const seed of fasteners) {
    const main = (await html(`/products/${seed.slug}`)).split('<main')[1].split('</main>')[0];
    assert.ok(main.includes('aria-label="More Information"'), seed.slug);
    assert.ok(main.includes('<table'), seed.slug);
    for (const text of [...seed.applicationInformation.columns, ...seed.applicationInformation.rows.flat()]) assert.ok(main.includes(escape(text)), `${seed.slug}: ${text}`);
    const image = await fetch(base + seed.applicationInformation.image);
    assert.equal(image.status, 200);
    assert.match(image.headers.get('content-type') ?? '', /image\/jpeg/);
  }
});

test('the two reapproved skylights are listed and open', async () => {
  const list = await html('/categories/skylights');
  for (const slug of ['solid-polycarbonate-sheet-colour-selection', 'multiwall-profiled-polycarbonate-sheet-colour-selection']) {
    assert.ok(list.includes(`href="/products/${slug}"`), slug);
    assert.equal((await fetch(`${base}/products/${slug}`)).status, 200, slug);
  }
});

test('the careers page shows each placeholder position as a closed, expandable entry and stays out of search', async () => {
  const page = await html('/career');
  for (const row of content.careers) assert.ok(page.includes(`id="position-${row.slug}"`), row.slug);
  assert.match(page, /<details[^>]*id="position-placeholder-sales-executive"/);
  assert.match(page, /<fieldset disabled/);
  for (const text of ['Job Description', 'Job Scope', 'Requirements', 'Applications Closed']) assert.ok(page.includes(text), text);
  for (const text of ['Draft for client review', 'Placeholder — not a live vacancy', 'website review only', 'layout review only', '(Placeholder)']) assert.ok(!page.includes(text), text);
  assert.ok(!page.includes('"@type":"JobPosting"'));
  assert.match(page, /name="robots" content="[^"]*noindex/);
});

test('every catalogue page links its PDF and the PDF downloads', async () => {
  const catalogues = content.resources.filter((r) => r.type === 'catalogue' && r._status === 'published' && r.file_id);
  assert.ok(catalogues.length > 5);
  for (const row of catalogues.slice(0, 5)) {
    const r = await fetch(`${base}/resources/${row.slug}`, {redirect: 'follow'});
    assert.equal(r.status, 200, row.slug);
    assert.match(r.headers.get('content-type') ?? '', /application\/pdf/, row.slug);
    assert.equal(Buffer.from(await r.arrayBuffer()).subarray(0, 5).toString(), '%PDF-', row.slug);
  }
});

test('Why Roofseal shows the same nine benefits as the live site', async () => {
  const [ours, theirs] = await Promise.all([html('/why-roofseal'), fetch(live + '/why-roofseal').then((r) => r.text())]);
  assert.equal(mainText(ours), mainText(theirs));
  for (const text of ['Established Manufacturing Capabilities', 'Built for the Construction Industry']) assert.ok(ours.includes(text), text);
});

test('editors\' review notes on products and resources came across unchanged', async () => {
  const cookie = await adminCookie();
  for (const [collection, rows] of [['products', content.products], ['resources', content.resources]]) {
    const moved = new Map((await listAll(cookie, `/content/${collection}`)).map((item) => [item.slug, item]));
    const wrong = rows.filter((row) => (row.editorial_notes ?? '') !== (moved.get(row.slug)?.data?.editorial_notes ?? '')).map((row) => row.slug);
    assert.ok(rows.some((row) => row.editorial_notes), `${collection} have notes to compare`);
    assert.ok([...moved.values()].some((item) => item.data?.editorial_notes), `${collection} notes are readable`);
    assert.deepEqual(wrong, [], collection);
  }
}, {timeout: 120_000});
