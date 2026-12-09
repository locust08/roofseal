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
