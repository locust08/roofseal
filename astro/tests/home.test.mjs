import assert from 'node:assert/strict';
import {before, test} from 'node:test';
import {adminCookie, api, base, html, listAll, live, mainText, titleOf, withEntry} from './helpers.mjs';

let cookie;
before(async () => { cookie = await adminCookie(); });

const markers = (page) => (page.match(/aria-label="View [^"]+"/g) ?? []).length;
const projectCards = (page) => (page.slice(page.indexOf('id="projects"')).match(/<article/g) ?? []).length;

test('home reads the same as the live page', async () => {
  const [ours, theirs] = await Promise.all([html('/'), (await fetch(live + '/')).text()]);
  assert.equal(titleOf(ours), titleOf(theirs));
  assert.equal(mainText(ours), mainText(theirs));
});

test('every section of the home page is there', async () => {
  const page = await html('/');
  for (const text of ['Welcome to Roofseal', '35+ Years of', 'Customer-Centric', 'Excellent Manufacturing Practice', 'Built Under the Roofseal Name', 'What We Offer', 'Our Brands', 'Roofseal Metal Roofing', 'Fix-Fas™', 'Sealframe™', 'Sealdor™', 'Metal Doors &amp; Frame']) assert.ok(page.includes(text), text);
  assert.match(page, /href="\/portfolio\/metal-roof"[^>]*>View All Metal Roof Projects/);
  assert.equal(markers(page), 11);
  assert.match(page, /id="building-product-information"/);
});

async function withoutCategory(slug, check) {
  await api(cookie, 'POST', `/content/categories/${slug}/unpublish`, {});
  try { await check(); } finally { await api(cookie, 'POST', `/content/categories/${slug}/publish`, {}); }
}

test('a marker whose category is a draft is hidden', async () => {
  await withoutCategory('fasteners', async () => assert.equal(markers(await html('/')), 10));
  assert.equal(markers(await html('/')), 11);
});

test('the marker that opens first can be changed, and none opens if it is hidden or "none"', async () => {
  await withEntry(cookie, 'page_home', 'home', {first_marker: 'fasteners'}, async () => {
    assert.match(await html('/'), /id="building-product-information"[^>]*aria-label="Fasteners"/);
    await withoutCategory('fasteners', async () => assert.ok(!(await html('/')).includes('id="building-product-information"')));
  });
  await withEntry(cookie, 'page_home', 'home', {first_marker: 'none'}, async () => {
    assert.ok(!(await html('/')).includes('id="building-product-information"'));
  });
  assert.match(await html('/'), /id="building-product-information"/);
});

async function metalRoofProjects() {
  return (await listAll(cookie, '/content/projects')).filter((p) => p.data.division === 'metal-roof' && p.status === 'published');
}

test('with two or none published projects the strip shows what there is and nothing breaks', async () => {
  const all = await metalRoofProjects();
  const hidden = [];
  try {
    for (const p of all.slice(2)) { await api(cookie, 'POST', `/content/projects/${p.slug}/unpublish`, {}); hidden.push(p); }
    const two = await html('/');
    assert.equal(projectCards(two), 2);
    assert.ok(!/NaN|undefined/.test(two.slice(two.indexOf('id="projects"'))));
    for (const p of all.slice(0, 2)) { await api(cookie, 'POST', `/content/projects/${p.slug}/unpublish`, {}); hidden.push(p); }
    const none = await fetch(base + '/');
    assert.equal(none.status, 200);
    const page = await none.text();
    assert.equal(projectCards(page), 0);
    assert.match(page, /Across Malaysia/);
  } finally { for (const p of hidden) await api(cookie, 'POST', `/content/projects/${p.slug}/publish`, {}); }
  assert.equal(projectCards(await html('/')), 3);
});

test('editing a brand and a heading changes the page; markup characters show as written', async () => {
  const brands = (await api(cookie, 'GET', '/content/page_home/home')).item.data.brands.map((b) => ({title: b.title, name: b.name, text: b.text}));
  brands[0].text = 'Fresh <b>brand</b> & text *x';
  await withEntry(cookie, 'page_home', 'home', {brands, hero_heading: 'Building *Better Roofs*'}, async () => {
    const page = await html('/');
    assert.match(page, /Fresh &lt;b&gt;brand&lt;\/b&gt; &amp; text \*x/);
    assert.match(page, /Better/);
    assert.ok(!page.includes('Lasting Value'));
  });
});

test('a cleared home entry shows the bundled content', async () => {
  await withEntry(cookie, 'page_home', 'home', {hero_heading: null, credentials: null, divisions: null}, async () => {
    const page = await html('/');
    assert.match(page, /Lasting/);
    assert.match(page, /35\+ Years of/);
    assert.match(page, /What We Offer/);
  });
});
