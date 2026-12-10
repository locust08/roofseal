import assert from 'node:assert/strict';
import {before, test} from 'node:test';
import {fixedRows} from '../src/content/defaults.ts';
import {adminCookie, api, html, live, mainText, titleOf, withEntry, migrate, seedContent} from './helpers.mjs';

let cookie;
// The compared pages list resources and careers, so this file loads them itself.
before(async () => { cookie = await adminCookie(); await seedContent(); await migrate(); }, {timeout: 900_000});

const pages = {careers: '/career', resources: '/resources', catalogues: '/catalogues', blogs: '/blogs', articles: '/blogs/articles', news: '/blogs/news', events: '/blogs/events'};

for (const [slug, path] of Object.entries(pages)) {
  test(`${path} reads the same as the live page`, async () => {
    const [ours, theirs] = await Promise.all([html(path), (await fetch(live + path)).text()]);
    assert.equal(titleOf(ours), titleOf(theirs));
    assert.equal(mainText(ours), mainText(theirs));
  });
}

test('changing a banner title and intro changes the page, then goes back', async () => {
  await withEntry(cookie, 'page_banners', 'resources', {title: 'Library', heading: 'Our *Library*', intro: 'Everything in one place.'}, async () => {
    const page = await html('/resources');
    assert.match(page, /Library/);
    assert.match(page, /Everything in one place\./);
    assert.ok(!page.includes('Browse Roofseal catalogues, material guides'));
  });
  assert.match(await html('/resources'), /Browse Roofseal catalogues, material guides/);
});

test('a banner entry that is not published shows the bundled text', async () => {
  await api(cookie, 'POST', '/content/page_banners/news/unpublish', {});
  try {
    const page = await html('/blogs/news');
    assert.match(page, />News</);
    assert.match(page, /Explore roofing articles, company news/);
  } finally { await api(cookie, 'POST', '/content/page_banners/news/publish', {}); }
});

test('text with markup characters in a banner shows as written', async () => {
  await withEntry(cookie, 'page_banners', 'catalogues', {intro: 'Tom & Jerry <b>bold</b> *open'}, async () => {
    const page = await html('/catalogues');
    assert.match(page, /Tom &amp; Jerry &lt;b&gt;bold&lt;\/b&gt; \*open/);
  });
});

test('the careers page is not indexed and its sections can be edited', async () => {
  assert.match(await html('/career'), /name="robots" content="[^"]*noindex/);
  await withEntry(cookie, 'page_careers', 'careers', {openings_heading: 'Open Roles', benefits: [{title: 'One', text: 'First'}, {title: 'Two', text: 'Second'}, {title: 'Three', text: 'Third'}]}, async () => {
    const page = await html('/career');
    assert.match(page, /Open Roles/);
    assert.ok(!page.includes('Available Positions'));
    assert.match(page, /<h3>Two<\/h3><p>Second<\/p>/);
  });
});

test('a cleared careers list shows the bundled one', async () => {
  await withEntry(cookie, 'page_careers', 'careers', {benefits: null}, async () => {
    assert.equal(((await html('/career')).match(/<article[^>]*data-fade/g) ?? []).length, 3);
  });
});

test('a list with a fixed design takes missing rows from the bundled ones and ignores extra rows', () => {
  const bundled = [{title: 'A', text: 'a'}, {title: 'B', text: 'b'}, {title: 'C', text: 'c'}];
  assert.deepEqual(fixedRows([{title: 'One', text: ''}], bundled), [{title: 'One', text: 'a'}, {title: 'B', text: 'b'}, {title: 'C', text: 'c'}]);
  assert.equal(fixedRows([{}, {}, {}, {title: 'extra'}], bundled).length, 3);
  assert.deepEqual(fixedRows(null, bundled), bundled);
});
