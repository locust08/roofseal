import assert from 'node:assert/strict';
import {before, test} from 'node:test';
import {adminCookie, api, base, html, listAll, live, mainText, titleOf, withEntry} from './helpers.mjs';

let cookie;
before(async () => { cookie = await adminCookie(); });

const articles = (page) => (page.match(/<article/g) ?? []).length;
const first = 'adelia-2-apartment';

for (const division of ['metal-roof', 'metal-doors-frames']) {
  test(`/portfolio/${division} reads the same as the live page`, async () => {
    const path = `/portfolio/${division}`;
    const [ours, theirs] = await Promise.all([html(path), (await fetch(live + path)).text()]);
    assert.equal(titleOf(ours), titleOf(theirs));
    assert.equal(mainText(ours), mainText(theirs));
  });
}

test('each division lists its published projects, and an unknown division is a 404', async () => {
  assert.equal(articles(await html('/portfolio/metal-roof')), 12);
  assert.equal(articles(await html('/portfolio/metal-doors-frames')), 4);
  assert.equal((await fetch(`${base}/portfolio/unknown`)).status, 404);
});

async function projectSlug(title) {
  const {item} = (await listAll(cookie, '/content/projects')).map((item) => ({item})).find(({item}) => item.data.title.startsWith(title));
  return item.slug;
}

test('an unpublished project is not shown, and comes back when published', async () => {
  const slug = await projectSlug('Adelia 2');
  await api(cookie, 'POST', `/content/projects/${slug}/unpublish`, {});
  try {
    const page = await html('/portfolio/metal-doors-frames');
    assert.equal(articles(page), 3);
    assert.ok(!page.includes('Adelia 2 Apartment'));
  } finally { await api(cookie, 'POST', `/content/projects/${slug}/publish`, {}); }
  assert.equal(articles(await html('/portfolio/metal-doors-frames')), 4);
});

test('a new draft project is not shown', async () => {
  const {item} = await api(cookie, 'POST', '/content/projects', {slug: `draft-project-${Date.now()}`, data: {title: 'Unfinished tower', division: 'metal-roof'}});
  try { assert.ok(!(await html('/portfolio/metal-roof')).includes('Unfinished tower')); }
  finally {
    await api(cookie, 'DELETE', `/content/projects/${item.id}`);
    await api(cookie, 'DELETE', `/content/projects/${item.id}/permanent`);
  }
});

test('a division with no published projects still renders its heading and filters', async () => {
  const items = (await listAll(cookie, '/content/projects')).filter((p) => p.data.division === 'metal-doors-frames' && p.status === 'published');
  for (const p of items) await api(cookie, 'POST', `/content/projects/${p.slug}/unpublish`, {});
  try {
    const response = await fetch(`${base}/portfolio/metal-doors-frames`);
    assert.equal(response.status, 200);
    const page = await response.text();
    assert.equal(articles(page), 0);
    assert.match(page, /Projects Across Malaysia/);
    assert.match(page, /href="\/portfolio\/metal-roof"/);
  } finally { for (const p of items) await api(cookie, 'POST', `/content/projects/${p.slug}/publish`, {}); }
});

test('changing a project\'s order reorders the cards', async () => {
  const slug = await projectSlug('Verando');
  const {item} = await api(cookie, 'GET', `/content/projects/${slug}`);
  await api(cookie, 'PUT', `/content/projects/${slug}`, {data: {display_order: 0}});
  await api(cookie, 'POST', `/content/projects/${slug}/publish`, {});
  try {
    const page = await html('/portfolio/metal-doors-frames');
    assert.ok(page.indexOf('Verando Residence') < page.indexOf('Adelia 2 Apartment'));
  } finally {
    await api(cookie, 'PUT', `/content/projects/${slug}`, {data: {display_order: item.data.display_order}});
    await api(cookie, 'POST', `/content/projects/${slug}/publish`, {});
  }
});

test('the portfolio intro can be edited, and {division} fills in the division name', async () => {
  await withEntry(cookie, 'page_banners', 'portfolio', {intro: 'Our {division} work.', heading: 'Selected *work*'}, async () => {
    const page = await html('/portfolio/metal-roof');
    assert.match(page, /Our metal roof work\./);
    assert.match(page, /<em[^>]*>(<[^>]+>)*work/);
  });
});
