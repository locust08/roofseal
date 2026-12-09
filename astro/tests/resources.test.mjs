import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {before, test} from 'node:test';
import {promisify} from 'node:util';
import {adminCookie, api, base, html, listAll, live, mainText} from './helpers.mjs';

const content = JSON.parse(readFileSync(new URL('../../.data/migration-source/content.json', import.meta.url), 'utf8'));
let cookie;
before(async () => {
  cookie = await adminCookie();
  await promisify(execFile)('node', ['scripts/migrate.mjs'], {cwd: new URL('..', import.meta.url), env: {...process.env, BASE: base}});
}, {timeout: 900_000});

const main = (body) => body.split('<main')[1]?.split('</main>')[0] ?? '';
const get = (path) => fetch(base + path, {redirect: 'manual'});
const published = (r) => r._status === 'published';
const post = content.resources.find((r) => r.type === 'article' && published(r));

for (const path of ['/resources', '/catalogues', '/blogs', '/blogs/articles', '/blogs/news', '/blogs/events', `/blogs/${post.slug}`]) {
  test(`${path} reads the same as the live page`, async () => {
    const [ours, theirs] = await Promise.all([html(path), (await fetch(live + path)).text()]);
    assert.equal(mainText(ours), mainText(theirs));
  });
}

test('current redirects still work', async () => {
  const catalogue = content.resources.find((r) => r.type === 'catalogue' && r.file_id && published(r));
  for (const [path, status, destination] of [
    ['/materials', 301, '/materials-from-bluescope-malaysia'],
    ['/bluescope-materials', 301, '/materials-from-bluescope-malaysia'],
    ['/articles', 301, '/blogs/articles'],
    ['/news', 301, '/blogs/news'],
    ['/events', 301, '/blogs/events'],
    ['/resources?type=catalogue', 307, '/catalogues'],
    ['/resources?type=material', 307, '/materials-from-bluescope-malaysia'],
    ['/resources?type=article', 307, '/blogs'],
    ['/resources/bluescope-materials', 308, '/materials-from-bluescope-malaysia'],
    [`/resources/${post.slug}`, 308, `/blogs/${post.slug}`],
    [`/resources/${catalogue.slug}`, 308, /^\/_emdash\/api\/media\/file\/.+\.pdf$/],
  ]) {
    const response = await get(path);
    assert.equal(response.status, status, path);
    const location = response.headers.get('location');
    if (destination instanceof RegExp) assert.match(location, destination, path);
    else assert.equal(location, destination, path);
  }
});

test('galleries, drafts and unknown addresses are 404', async () => {
  const gallery = content.resources.find((r) => r.type === 'gallery' && published(r));
  const draft = content.resources.find((r) => r.type === 'article' && !published(r));
  for (const path of ['/resources?type=gallery', `/resources/${gallery.slug}`, `/resources/${draft.slug}`, `/blogs/${draft.slug}`, '/blogs/no-such', '/resources/no-such']) {
    assert.equal((await get(path)).status, 404, path);
  }
  for (const path of ['/resources', '/blogs']) assert.ok(!main(await html(path)).includes(draft.slug), path);
});

test('a new resource: file labels, rich text and materials; a catalogue without a file is 404', async () => {
  const stamp = Date.now();
  const files = (await listAll(cookie, '/media')).filter((m) => m.mimeType === 'application/pdf').slice(0, 2);
  const file = (m) => ({id: m.id, provider: 'local', filename: m.filename, mimeType: m.mimeType, size: m.size, meta: {storageKey: m.storageKey}});
  const make = async (slug, data) => {
    const {item} = await api(cookie, 'POST', '/content/resources', {slug, data});
    await api(cookie, 'POST', `/content/resources/${item.id}/publish`, {});
    return item;
  };
  const span = (text, marks = []) => ({_type: 'span', _key: text, text, marks});
  const made = [
    await make(`material-${stamp}`, {title: 'Test material', type: 'material', excerpt: 'About it',
      content: [{_type: 'block', _key: 'a', style: 'h2', markDefs: [], children: [span('A heading')]}, {_type: 'block', _key: 'b', style: 'normal', markDefs: [], children: [span('Bold words', ['strong'])]}],
      attachments: files.map((m, i) => ({_type: 'attachment', _version: 1, _key: `a${i}`, file: file(m), label: `Datasheet ${i + 1}`})),
      materials: [{name: 'Steel', coating_mass: 'AZ150', warranty: '25 years'}]}),
    await make(`nofile-${stamp}`, {title: 'No file', type: 'catalogue'}),
  ];
  try {
    const body = main(await html(`/resources/material-${stamp}`));
    for (const wanted of ['Datasheet 1', 'Datasheet 2', '<strong>Bold words</strong>', '<table', 'AZ150', 'About it']) assert.ok(body.includes(wanted), wanted);
    assert.match(body.replace(/<[^>]+>/g, ' '), /A\s+heading/);
    assert.equal((await get(`/resources/nofile-${stamp}`)).status, 404);
  } finally {
    for (const {id} of made) {
      await api(cookie, 'DELETE', `/content/resources/${id}`);
      await api(cookie, 'DELETE', `/content/resources/${id}/permanent`);
    }
  }
});

test('category pages name their canonical address', async () => {
  for (const path of ['/blogs/articles', '/blogs/news', '/blogs/events']) assert.ok((await html(path)).includes(`rel="canonical" href="${path}"`), path);
});
