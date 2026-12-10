import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {before, test} from 'node:test';
import {adminCookie, api, base, listAll} from './helpers.mjs';

let cookie;
const seed = () => execFileSync('node', ['scripts/seed-content.mjs'], {cwd: new URL('..', import.meta.url), env: {...process.env, BASE: base}, encoding: 'utf8'});
before(async () => { cookie = await adminCookie(); });

const singles = {page_home: 'home', page_why: 'why', page_doors_frames: 'doors-frames', page_metal_roofing: 'metal-roofing', page_roof_covering: 'roof-covering', page_metal_roof_system: 'metal-roof-system', page_privacy: 'privacy', page_terms: 'terms', page_careers: 'careers', page_contact: 'contact'};
const banners = ['careers', 'portfolio', 'resources', 'catalogues', 'blogs', 'articles', 'news', 'events', 'bluescope'];

test('seeding publishes every fixed page, banner and project', async () => {
  seed();
  for (const [collection, slug] of Object.entries(singles)) {
    const {item} = await api(cookie, 'GET', `/content/${collection}/${slug}`);
    assert.equal(item.status, 'published', collection);
  }
  for (const slug of banners) assert.equal((await api(cookie, 'GET', `/content/page_banners/${slug}`)).item.status, 'published', slug);
  const projects = (await listAll(cookie, '/content/projects')).filter((p) => p.status === 'published');
  assert.equal(projects.filter((p) => p.data.division === 'metal-roof').length, 12);
  assert.equal(projects.filter((p) => p.data.division === 'metal-doors-frames').length, 74);
  const first = projects.filter((p) => p.data.division === 'metal-roof').sort((a, b) => a.data.display_order - b.data.display_order)[0];
  assert.equal(first.data.title, '130 Units Semi-D House, Clover Garden Residence');
});

test('seeding twice changes nothing and keeps an editor\'s change', async () => {
  seed();
  const count = async () => (await listAll(cookie, '/content/projects')).length;
  const before = await count();
  const why = (await api(cookie, 'GET', '/content/page_why/why')).item;
  await api(cookie, 'PUT', '/content/page_why/why', {data: {seo_title: 'Edited title'}});
  await api(cookie, 'POST', '/content/page_why/why/publish', {});
  try {
    const out = seed();
    assert.doesNotMatch(out, /created/);
    assert.equal(await count(), before);
    assert.equal((await api(cookie, 'GET', '/content/page_why/why')).item.data.seo_title, 'Edited title');
  } finally {
    await api(cookie, 'PUT', '/content/page_why/why', {data: {seo_title: why.data.seo_title}});
    await api(cookie, 'POST', '/content/page_why/why/publish', {});
  }
});
