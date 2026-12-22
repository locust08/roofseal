// The root tests named image files in Next markup. Here the check is the picture itself:
// every image a page shows is the same bytes on the new site as on the live one.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {base, live, originalPicture} from './helpers.mjs';

const sources = (body) => [...body.matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/g)].map((m) => originalPicture(m[1].replace(/&(amp|#38);/g, '&'))).filter((src) => !/^data:|\/@vite|\/_next\/static|\/_astro\//.test(src));
const digest = async (origin, src) => {
  const r = await fetch(new URL(src, origin));
  return r.ok ? createHash('sha256').update(Buffer.from(await r.arrayBuffer())).digest('hex').slice(0, 12) : `HTTP ${r.status}`;
};
const pictures = async (origin, path) => {
  const body = await (await fetch(origin + path)).text();
  const found = await Promise.all([...new Set(sources(body))].map((src) => digest(origin, src)));
  return found.sort();
};

// /catalogues is left out: its card pictures are resized copies on both sites, and thumbnails.test.mjs compares their weight.
const pages = [
  '/about', '/why-roofseal', '/roof-covering', '/metal-roof-system', '/metal-roofing-division', '/doors-frames-division',
  '/categories/insulation', '/categories/gutter-roof-component', '/categories/structural', '/categories/skylights', '/categories/metal-door-frames',
  '/categories/fire-rated-doors-supplier-malaysia', '/categories/glass-wool-insulation-supplier-malaysia', '/categories/rockwool-insulation-supplier-malaysia',
  '/categories/aluminium-foil-insulation-malaysia', '/categories/roofing-mesh', '/categories/rain-gutter-systems-malaysia', '/categories/capping-flashing',
  '/categories/waterproofing', '/categories/fasteners', '/contact-us', '/', '/career', '/blogs/events', '/privacy-policy', '/terms-and-conditions',
  '/blogs/articles', '/blogs/news', '/materials-from-bluescope-malaysia', '/portfolio/metal-roof',
];

for (const path of pages) {
  test(`${path} shows the same pictures as the live site`, async () => {
    const [ours, theirs] = await Promise.all([pictures(base, path), pictures(live, path)]);
    // Pictures the live site shows must all appear on the new one (it may add none).
    assert.ok(theirs.length > 0, 'the live page shows pictures');
    const missing = theirs.filter((hash) => !ours.includes(hash));
    assert.deepEqual(missing, [], `ours ${ours.length}, live ${theirs.length}`);
  }, {timeout: 120_000});
}
