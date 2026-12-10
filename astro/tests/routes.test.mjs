import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {before, test} from 'node:test';
import {promisify} from 'node:util';
import {adminCookie, base, html} from './helpers.mjs';

const content = JSON.parse(readFileSync(new URL('../../.data/migration-source/content.json', import.meta.url), 'utf8'));
before(async () => {
  await adminCookie();
  await promisify(execFile)('node', ['scripts/migrate.mjs'], {cwd: new URL('..', import.meta.url), env: {...process.env, BASE: base}});
}, {timeout: 900_000});

test('every published product, category and blog address answers 200 and every draft 404', async () => {
  const routes = [
    ...content.products.map((r) => ['/products/', r]),
    ...content.categories.map((r) => ['/categories/', r]),
    ...content.resources.filter((r) => r.type === 'article').map((r) => ['/blogs/', r]),
  ];
  const wrong = [];
  for (const [prefix, record] of routes) {
    const expected = record._status === 'published' ? 200 : 404;
    const {status} = await fetch(base + prefix + encodeURIComponent(record.slug));
    if (status !== expected) wrong.push(`${prefix}${record.slug}: ${status}, expected ${expected}`);
  }
  assert.deepEqual(wrong, []);
}, {timeout: 600_000});

const noindex = /<meta name="robots" content="noindex, nofollow"/;
const fixed = [
  ['/', false], ['/about', false], ['/why-roofseal', false], ['/metal-roofing-division', false], ['/doors-frames-division', false],
  ['/roof-covering', false], ['/metal-roof-system', false], ['/materials-from-bluescope-malaysia', false], ['/catalogues', false],
  ['/resources', false], ['/blogs', false], ['/blogs/articles', false], ['/blogs/news', false], ['/blogs/events', false],
  ['/portfolio/metal-roof', false], ['/portfolio/metal-doors-frames', false],
  ['/contact-us', false], ['/quote-list', false], ['/career', true], ['/privacy-policy', true], ['/terms-and-conditions', true],
];

test('every fixed page answers 200, and only the careers and legal pages are kept out of search', async () => {
  const wrong = [];
  for (const [path, hidden] of fixed) {
    const response = await fetch(base + path);
    if (response.status !== 200) wrong.push(`${path}: ${response.status}`);
    else if (noindex.test(await response.text()) !== hidden) wrong.push(`${path}: noindex should be ${hidden}`);
  }
  assert.deepEqual(wrong, []);
});

test('the old addresses still move, and development-only or unbuilt pages are 404', async () => {
  const moves = {'/materials': '/materials-from-bluescope-malaysia', '/bluescope-materials': '/materials-from-bluescope-malaysia', '/articles': '/blogs/articles', '/news': '/blogs/news', '/events': '/blogs/events'};
  for (const [from, to] of Object.entries(moves)) {
    const response = await fetch(base + from, {redirect: 'manual'});
    assert.equal(response.status, 301, from);
    assert.equal(new URL(response.headers.get('location'), base).pathname, to, from);
  }
  for (const path of ['/draft-content/privacy', '/portfolio/nothing', '/products/nothing', '/categories/nothing']) assert.equal((await fetch(base + path)).status, 404, path);
});

test('every address linked from the home page, header and footer exists', async () => {
  const page = await html('/');
  const links = new Set([...page.matchAll(/href="(\/[^"#?]*)/g)].map((m) => m[1]).filter((href) => !/^\/(_emdash|sites|_astro|src|@)/.test(href) && !/\.[a-z0-9]{2,4}$/i.test(href)));
  const missing = [];
  for (const href of links) {
    const response = await fetch(base + href, {redirect: 'manual'});
    if (response.status >= 400) missing.push(`${href}: ${response.status}`);
  }
  assert.deepEqual(missing, []);
});

test('the enquiry route takes only POST, and the enquiries screen is closed to a visitor', async () => {
  assert.equal((await fetch(base + '/api/submit-enquiry')).status, 405);
  assert.equal((await fetch(base + '/studio/enquiries')).status, 403);
  assert.equal((await fetch(base + '/studio/enquiries/1')).status, 403);
});
