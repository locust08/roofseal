import assert from 'node:assert/strict';
import {before, test} from 'node:test';
import {splitMaterialContent} from '../src/content/material-content.ts';
import {adminCookie, api, base, html, live, mainText, titleOf} from './helpers.mjs';

let cookie;
before(async () => { cookie = await adminCookie(); });

const block = (text, style = 'normal') => ({_type: 'block', _key: text, style, children: [{_type: 'span', _key: 's', text, marks: []}], markDefs: []});
const texts = (blocks) => blocks.map((b) => b.children[0].text);

test('with no tab heading, everything is the introduction and the three tabs are empty', () => {
  const {introduction, sections} = splitMaterialContent([block('Intro'), block('More', 'h2')]);
  assert.deepEqual(texts(introduction), ['Intro', 'More']);
  assert.deepEqual(sections.map((s) => [s.id, s.content.length]), [['colorbond', 0], ['primamaju', 0], ['zacs', 0]]);
});

test('each tab takes its heading and what follows, in order, even when the tabs come out of order', () => {
  const {introduction, sections} = splitMaterialContent([
    block('Intro'), block('Why steel', 'h2'),
    block('BlueScope ZACS® steel', 'h2'), block('zacs text'),
    block('Clean COLORBOND® steel', 'h2'), block('c1'), block('c2'),
    block('PRIMAMAJU®', 'h3'), block('p1'),
  ]);
  assert.deepEqual(texts(introduction), ['Intro', 'Why steel']);
  const by = Object.fromEntries(sections.map((s) => [s.id, texts(s.content)]));
  assert.deepEqual(by, {zacs: ['BlueScope ZACS® steel', 'zacs text'], colorbond: ['Clean COLORBOND® steel', 'c1', 'c2'], primamaju: ['PRIMAMAJU®', 'p1']});
});

test('a heading that names no tab stays with the section it is in', () => {
  const {introduction, sections} = splitMaterialContent([block('Intro'), block('Colorbond', 'h2'), block('Note', 'h2'), block('x')]);
  assert.deepEqual(texts(introduction), ['Intro']);
  assert.deepEqual(texts(sections[0].content), ['Colorbond', 'Note', 'x']);
});

test('the BlueScope page reads the same as the live page', async () => {
  const path = '/materials-from-bluescope-malaysia';
  const [ours, theirs] = await Promise.all([html(path), (await fetch(live + path)).text()]);
  assert.equal(titleOf(ours), titleOf(theirs));
  assert.equal(mainText(ours), mainText(theirs));
  assert.match(ours, /<link rel="canonical" href="https?:\/\/[^"]+\/materials-from-bluescope-malaysia"/);
});

test('it has three tabs, a steel table and colour charts that load', async () => {
  const page = await html('/materials-from-bluescope-malaysia');
  assert.equal((page.match(/role="tab"/g) ?? []).length, 3);
  assert.match(page, /<table/);
  for (const src of [...page.matchAll(/<img[^>]+src="(\/api\/media\/file\/[^"]+)"/g)].map((m) => m[1])) {
    const r = await fetch(base + src);
    assert.equal(r.status, 200, src);
  }
});

test('the old addresses move here, and a draft page is a 404', async () => {
  for (const old of ['/materials', '/bluescope-materials']) {
    const r = await fetch(base + old, {redirect: 'manual'});
    assert.equal(r.status, 301, old);
    assert.match(r.headers.get('location'), /\/materials-from-bluescope-malaysia$/);
  }
  await api(cookie, 'POST', '/content/resources/bluescope-materials/unpublish', {});
  try { assert.equal((await fetch(base + '/materials-from-bluescope-malaysia')).status, 404); }
  finally { await api(cookie, 'POST', '/content/resources/bluescope-materials/publish', {}); }
  assert.equal((await fetch(base + '/materials-from-bluescope-malaysia')).status, 200);
});

test('the banner text can be edited', async () => {
  const before = (await api(cookie, 'GET', '/content/page_banners/bluescope')).item.data;
  const put = async (data) => { await api(cookie, 'PUT', '/content/page_banners/bluescope', {data}); await api(cookie, 'POST', '/content/page_banners/bluescope/publish', {}); };
  await put({heading: 'Our steel suppliers'});
  try { assert.match(await html('/materials-from-bluescope-malaysia'), /Our steel suppliers/); }
  finally { await put({heading: before.heading}); }
});
