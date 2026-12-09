import assert from 'node:assert/strict';
import {test} from 'node:test';
const base = process.env.SPIKE_BASE ?? 'http://localhost:4321';

test('published entry renders through React on the server', async () => {
  const r = await fetch(base + '/notes/hello');
  assert.equal(r.status, 200);
  assert.match(await r.text(), /<h1[^>]*>Hello<\/h1>/);
});

test('draft entry is not public', async () => {
  assert.equal((await fetch(base + '/notes/secret')).status, 404);
});

test('anonymous HTML carries no edit attributes, even with the edit cookie', async () => {
  const r = await fetch(base + '/notes/hello', {headers: {cookie: 'emdash-edit-mode=true'}});
  assert.doesNotMatch(await r.text(), /data-emdash-ref/);
});

// Dev-only sign-in: exists only under `astro dev`.
async function editorCookie() {
  const r = await fetch(base + '/_emdash/api/setup/dev-bypass?redirect=/_emdash/admin', {redirect: 'manual'});
  const jar = r.headers.getSetCookie().map((c) => c.split(';')[0]);
  assert.ok(jar.length, 'dev sign-in returned no session cookie');
  return [...jar, 'emdash-edit-mode=true'].join('; ');
}

test('signed-in editor in edit mode gets the attribute on the React heading', async () => {
  const r = await fetch(base + '/notes/hello', {headers: {cookie: await editorCookie()}});
  assert.match(await r.text(), /<h1[^>]*data-emdash-ref=[^>]*>Hello<\/h1>/);
});

test('editor gets edit attributes for image and repeater inside React', async () => {
  const html = await (await fetch(base + '/notes/hello', {headers: {cookie: await editorCookie()}})).text();
  assert.match(html, /<figure[^>]*data-emdash-ref=[^>]*photo/);
  assert.match(html, /<ul[^>]*data-emdash-ref=[^>]*points/);
  assert.match(html, /<li[^>]*>First point<\/li>/);
});

test('uploaded image renders and is served to visitors', async () => {
  const html = await (await fetch(base + '/notes/hello')).text();
  const src = html.match(/<img[^>]*src="([^"]+)"/)?.[1];
  assert.ok(src, 'no image in page');
  assert.equal((await fetch(base + src)).status, 200);
});

// The draft has no photo or points: EmDash returns null for empty fields, not undefined.
test('preview link shows a draft with empty fields to a visitor', async () => {
  const r = await fetch(base + '/_emdash/api/content/notes/secret/preview-url', {
    method: 'POST',
    headers: {cookie: await editorCookie(), 'X-EmDash-Request': '1', origin: base, 'content-type': 'application/json'},
    body: '{}',
  });
  const {data} = await r.json();
  const page = await fetch(base + data.url);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /<h1[^>]*>Secret<\/h1>/);
});
