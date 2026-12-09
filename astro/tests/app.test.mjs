import assert from 'node:assert/strict';
import {test} from 'node:test';
const base = process.env.ASTRO_BASE ?? 'http://localhost:4322';

test('unknown address renders the styled 404', async () => {
  const r = await fetch(base + '/no-such-page');
  assert.equal(r.status, 404);
  const html = await r.text();
  assert.match(html, /<html[^>]*lang="en"/);
  assert.match(html, /Page not found/);
});
