import assert from 'node:assert/strict';
import {before, test} from 'node:test';
import {adminCookie, api, base, html, listAll, seedContent} from './helpers.mjs';

const live = process.env.BASELINE ?? 'https://roofseal.sites.locus-t.com';
// Visible text of <main> and <footer>, ignoring whitespace.
const visible = (body) => ['main', 'footer'].map((tag) => (body.match(new RegExp(`<${tag}[\\s\\S]*</${tag}>`))?.[0] ?? '')
  .replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, '')).join('|');

let cookie;
before(async () => {
  cookie = await adminCookie();
  await seedContent();
});
const entry = async () => (await api(cookie, 'GET', '/content/page_about/about')).item;
async function publish(data) {
  await api(cookie, 'PUT', '/content/page_about/about', {data});
  await api(cookie, 'POST', '/content/page_about/about/publish', {});
}
// Change fields, check, then put the old values back.
async function withData(data, check) {
  const before = (await entry()).data;
  await publish(data);
  try { await check(); } finally { await publish(Object.fromEntries(Object.keys(data).map((k) => [k, before[k]]))); }
}

test('About reads the same as the live page', async () => {
  const r = await fetch(base + '/about');
  assert.equal(r.status, 200);
  const body = await r.text();
  assert.match(body, /<title>About Us \| Roofseal<\/title>/);
  // A blog category is left out of the menu while it has no posts, and a new database has none yet.
  const menu = (text) => text.replace(/(Articles)?(News)?(Events)?ContactDetails/, 'ContactDetails');
  assert.equal(menu(visible(body)), menu(visible(await (await fetch(live + '/about')).text())));
});

test('images come from the media library', async () => {
  assert.match(await html('/about'), /src="\/_image\?href=%2F_emdash%2Fapi%2Fmedia%2Ffile%2F/);
});

test('a published change shows, with its highlight', () => withData({team_heading: 'Changed *heading*'}, async () => {
  assert.match(await html('/about'), /Changed[\s\S]{0,200}<em/);
}));

test('cleared fields fall back to the bundled content', () => withData({team_text: null, team_photo: null, milestones: null}, async () => {
  const r = await fetch(base + '/about');
  assert.equal(r.status, 200);
  const body = await r.text();
  assert.match(body, /Our team brings practical industry knowledge/);
  assert.match(body, /<img[^>]*src="\/sites\/roofseal\/bugherd\/about-team\.webp"/);
  assert.match(body, /1990/);
}));

test('markup typed into a field is shown as text', () => withData({team_text: '<img src=x onerror=alert(1)> & co'}, async () => {
  const body = await html('/about');
  assert.doesNotMatch(body.replace(/<astro-island[^>]*>/g, ''), /<img src=x/);
  assert.match(body, /&lt;img src=x/);
}));

test('running the content script again keeps edits and adds no media', () => withData({team_text: 'Edited by an editor'}, async () => {
  const count = async () => (await listAll(cookie, '/media')).length;
  const media = await count();
  await seedContent();
  assert.equal((await entry()).data.team_text, 'Edited by an editor');
  assert.equal(await count(), media);
}));

test('running the content script again keeps menu changes', async () => {
  const items = async () => (await api(cookie, 'GET', '/menus/footer-quick')).items;
  const career = (await items()).find((item) => item.label === 'Career');
  await api(cookie, 'DELETE', `/menus/footer-quick/items/${career.id}`);
  try {
    await seedContent();
    assert.ok(!(await items()).some((item) => item.label === 'Career'), 'the removed link came back');
  } finally {
    if (!(await items()).some((item) => item.label === 'Career'))
      await api(cookie, 'POST', '/menus/footer-quick/items', {type: 'custom', label: 'Career', customUrl: '/career', sortOrder: career.sort_order ?? career.sortOrder ?? 3});
  }
});

// The script uploads every image again when it has to recreate the page.
test('recreating the About entry adds no media', async () => {
  const count = async () => (await listAll(cookie, '/media')).length;
  const media = await count();
  await api(cookie, 'PUT', '/content/page_about/about', {slug: 'about-kept'});
  try {
    await seedContent();
    assert.ok((await entry()).publishedAt, 'the script did not recreate the page');
    assert.equal(await count(), media);
  } finally {
    const made = await api(cookie, 'GET', '/content/page_about/about').catch(() => null);
    if (made) {
      await api(cookie, 'DELETE', `/content/page_about/${made.item.id}`);
      await api(cookie, 'DELETE', `/content/page_about/${made.item.id}/permanent`);
    }
    await api(cookie, 'PUT', '/content/page_about/about-kept', {slug: 'about'});
  }
});

test('line breaks an editor types are shown to visitors', () => withData({team_text: 'First line\nSecond line'}, async () => {
  assert.match(await html('/about'), /<p style="white-space:pre-line">First line\nSecond line<\/p>/);
}));

// The page's own styles must override the global ones, as in the current site.
test('global styles load before component styles', async () => {
  const sheets = [...(await html('/about')).matchAll(/data-vite-dev-id="([^"]+\.css)/g)].map((m) => m[1]);
  const at = (name) => sheets.findIndex((path) => path.endsWith(name));
  assert.ok(at('roofseal.css') >= 0 && at('about.module.css') >= 0, sheets.join('\n'));
  assert.ok(at('roofseal.css') < at('about.module.css'), sheets.join('\n'));
});
