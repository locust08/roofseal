import assert from 'node:assert/strict';
import {existsSync, statSync} from 'node:fs';
import {test} from 'node:test';
import map from '../src/content/optimized-images.json' with {type: 'json'};
import {picture} from '../src/lib/images.ts';

test('CMS photos are resized through /_image with a choice of widths', () => {
  const src = '/_emdash/api/media/file/01ABC.png';
  const out = picture(src);
  assert.equal(out.src, `/_image?href=${encodeURIComponent(src)}&w=1600&f=webp`);
  assert.equal(out.srcSet.split(', ').length, 3);
  assert.equal(out.sizes, '100vw');
});

test('vector and unknown pictures are left as they are', () => {
  for (const src of ['/_emdash/api/media/file/01ABC.svg', '/sites/roofseal/x.svg', 'https://example.test/a.png']) assert.deepEqual(picture(src), {src});
});

test('each heavy bundled picture has a smaller copy that exists', () => {
  const entries = Object.entries(map);
  assert.ok(entries.length >= 8);
  for (const [from, to] of entries) {
    assert.ok(existsSync(new URL(`../../public${to}`, import.meta.url)), to);
    assert.ok(statSync(new URL(`../../public${to}`, import.meta.url)).size < statSync(new URL(`../../public${from}`, import.meta.url)).size, to);
    assert.equal(picture(from).src, to);
  }
});
