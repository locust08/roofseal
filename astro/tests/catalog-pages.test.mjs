import assert from 'node:assert/strict';
import {before, test} from 'node:test';
import {adminCookie, api, html, live, mainText, titleOf, withEntry} from './helpers.mjs';

let cookie;
before(async () => { cookie = await adminCookie(); });

for (const path of ['/metal-roofing-division', '/roof-covering', '/metal-roof-system']) {
  test(`${path} reads the same as the live page`, async () => {
    const [ours, theirs] = await Promise.all([html(path), (await fetch(live + path)).text()]);
    assert.equal(titleOf(ours), titleOf(theirs));
    assert.equal(mainText(ours), mainText(theirs));
  });
}

async function without(slug, check) {
  await api(cookie, 'POST', `/content/categories/${slug}/unpublish`, {});
  try { await check(); } finally { await api(cookie, 'POST', `/content/categories/${slug}/publish`, {}); }
}

test('the division lists its five categories, and a draft category drops out', async () => {
  const cards = (page) => (page.match(/class="category-card"/g) ?? []).length;
  const page = await html('/metal-roofing-division');
  assert.equal(cards(page), 5);
  assert.match(page, /href="\/categories\/skylights"[^>]*class="category-card"/);
  await without('skylights', async () => {
    const reduced = await html('/metal-roofing-division');
    assert.equal(cards(reduced), 4);
    assert.doesNotMatch(reduced, /href="\/categories\/skylights"[^>]*class="category-card"/);
  });
  assert.equal(cards(await html('/metal-roofing-division')), 5);
});

test('an unpublished roof covering category is a 404, and the division still renders', async () => {
  await without('roof-covering', async () => {
    assert.equal((await fetch(`${process.env.ASTRO_BASE ?? 'http://localhost:4322'}/roof-covering`)).status, 404);
    assert.equal((await fetch(`${process.env.ASTRO_BASE ?? 'http://localhost:4322'}/metal-roofing-division`)).status, 200);
  });
  assert.equal((await fetch(`${process.env.ASTRO_BASE ?? 'http://localhost:4322'}/roof-covering`)).status, 200);
});

test('roof covering lists its subcategories and both groups of questions', async () => {
  const page = await html('/roof-covering');
  assert.match(page, /class="category-card"/);
  assert.equal((page.match(/<details/g) ?? []).length >= 2, true);
  assert.match(page, /Why[\s\S]{0,120}Metal Roofing/);
});

test('metal roof system lists all products of its category', async () => {
  const page = await html('/metal-roof-system');
  const listed = (page.match(/href="\/products\//g) ?? []).length;
  const live_ = ((await (await fetch(`${live}/metal-roof-system`)).text()).match(/href="\/products\//g) ?? []).length;
  assert.equal(listed, live_);
  assert.ok(listed > 0);
});

test('editing the division, roof covering and system text changes the pages', async () => {
  await withEntry(cookie, 'page_metal_roofing', 'metal-roofing', {intro_text: 'One.\n\nTwo.', intro_heading: 'All *roofs*'}, async () => {
    assert.match(await html('/metal-roofing-division'), /<p[^>]*>One\.<\/p><p[^>]*>Two\.<\/p>/);
  });
  await withEntry(cookie, 'page_roof_covering', 'roof-covering', {faq_metal_heading: 'Why *Steel*?'}, async () => {
    assert.match(await html('/roof-covering'), /Steel/);
  });
  await withEntry(cookie, 'page_metal_roof_system', 'metal-roof-system', {more_text: 'Fresh information text.', types: [{text: 'A'}, {text: 'B'}, {text: 'C'}, {text: 'D'}]}, async () => {
    const page = await html('/metal-roof-system');
    assert.match(page, /Fresh information text\./);
    assert.equal((page.match(/<li>[ABCD]<\/li>/g) ?? []).length, 4);
  });
  assert.match(await html('/metal-roof-system'), /DECK Profile/);
});

test('unsafe characters in a page are shown as written', async () => {
  await withEntry(cookie, 'page_metal_roof_system', 'metal-roof-system', {more_text: 'a <b>b</b> & *c'}, async () => {
    assert.match(await html('/metal-roof-system'), /a &lt;b&gt;b&lt;\/b&gt; &amp; \*c/);
  });
});
