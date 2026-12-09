import assert from 'node:assert/strict';
import {test} from 'node:test';
import {base, live} from './helpers.mjs';
import {thumb} from '../src/lib/thumb.ts';

test('a stored picture is asked for at card size, any other address is left alone', () => {
  assert.equal(thumb('/_emdash/api/media/file/ABC.jpg', 640), '/_image?href=%2F_emdash%2Fapi%2Fmedia%2Ffile%2FABC.jpg&w=640&f=webp');
  assert.equal(thumb('/sites/roofseal/banners/x.webp', 640), '/sites/roofseal/banners/x.webp');
  assert.equal(thumb('', 640), '');
});

const weight = async (origin) => {
  const body = await (await fetch(origin + '/catalogues')).text();
  const srcs = [...new Set([...body.matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&')).filter((s) => !/^data:|@vite|_next\/static/.test(s)))];
  let bytes = 0;
  for (const src of srcs) bytes += (await (await fetch(new URL(src, origin))).arrayBuffer()).byteLength;
  return bytes;
};

test('the catalogue list loads no more picture weight than the live site (plus a quarter)', async () => {
  const [ours, theirs] = [await weight(base), await weight(live)];
  assert.ok(ours <= theirs * 1.25, `ours ${Math.round(ours / 1024)} KB, live ${Math.round(theirs / 1024)} KB`);
}, {timeout: 120_000});
