// Every address answers with the same kind of status on the new site as on the live one.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {base, live, titleOf} from './helpers.mjs';
import {readSource} from '../scripts/lib/source.mjs';

const content = readSource();
const kind = (status) => (status >= 200 && status < 300 ? '2xx' : [301, 308].includes(status) ? 'permanent' : status >= 300 && status < 400 ? 'temporary' : String(status));
const probe = async (origin, path) => {
  for (let attempt = 0; ; attempt++) {
    try {
      const r = await fetch(origin + path, {redirect: 'manual'});
      await r.body?.cancel();
      if (r.status >= 500) throw new Error(`${origin}${path}: ${r.status}`);
      const location = r.headers.get('location');
      const target = location && new URL(location, origin);
      // A catalogue address moves to its file; the file's address differs by design (EmDash media ids), so compare only that it is a file.
      return {kind: kind(r.status), to: !target ? '' : /\/media\/file\//.test(target.pathname) ? '(file)' : target.pathname + target.search};
    } catch (error) {
      if (attempt >= 2) throw error;
    }
  }
};
// Differences that are on purpose: path → reason.
const allowed = new Map([
  ['/studio/enquiries', 'admin screen is new: 403 for visitors'],
  ['/studio/enquiries/1', 'admin screen is new: 403 for visitors'],
  ['/api/submit-enquiry', 'GET answers 405 with Allow: POST'],
]);

async function compare(paths) {
  const wrong = [];
  let next = 0;
  await Promise.all(Array.from({length: 8}, async () => {
    while (next < paths.length) {
      const path = paths[next++];
      if (allowed.has(path)) continue;
      const [ours, theirs] = await Promise.all([probe(base, path), probe(live, path)]);
      if (ours.kind !== theirs.kind || ours.to !== theirs.to) wrong.push(`${path}: ours ${ours.kind} ${ours.to} vs live ${theirs.kind} ${theirs.to}`);
    }
  }));
  return wrong.sort();
}

test('fixed pages, old addresses and unknown addresses answer as on the live site', async () => {
  const paths = [
    '/', '/about', '/why-roofseal', '/metal-roofing-division', '/doors-frames-division', '/roof-covering', '/metal-roof-system',
    '/materials-from-bluescope-malaysia', '/catalogues', '/resources', '/blogs', '/blogs/articles', '/blogs/news', '/blogs/events',
    '/portfolio/metal-roof', '/portfolio/metal-doors-frames', '/career', '/contact-us', '/quote-list', '/privacy-policy', '/terms-and-conditions',
    '/materials', '/bluescope-materials', '/articles', '/news', '/events',
    ...['blog', 'article', 'news', 'event', 'catalogue', 'material'].map((type) => `/resources?type=${type}`),
    '/nope', '/products/nope', '/categories/nope', '/blogs/nope', '/portfolio/nope', '/draft-content/x', '/api/nope', ...allowed.keys(),
  ];
  assert.deepEqual(await compare(paths), []);
}, {timeout: 600_000});

test('every product, category, resource and career address, published or draft, answers as on the live site', async () => {
  const paths = [
    ...content.products.map((r) => `/products/${encodeURIComponent(r.slug)}`),
    ...content.categories.map((r) => `/categories/${encodeURIComponent(r.slug)}`),
    ...content.resources.flatMap((r) => [`/resources/${encodeURIComponent(r.slug)}`, ...(r.type === 'article' ? [`/blogs/${encodeURIComponent(r.slug)}`] : [])]),
  ];
  assert.deepEqual(await compare(paths), []);
}, {timeout: 900_000});

test('a position address, which only EmDash preview links use, shows the careers page and never a draft', async () => {
  // Live has no such address (404). Ours answers 200 for a published position, so a link from the admin works; a made-up one is 404.
  for (const r of content.careers) assert.equal((await fetch(`${base}/careers/${encodeURIComponent(r.slug)}`)).status, 200, r.slug);
  assert.equal((await fetch(`${base}/careers/nope`)).status, 404);
});

test('every media file the live site serves is served by the new site too', async () => {
  const paths = content.media.map((r) => `/api/media/file/${encodeURIComponent(r.filename)}`);
  const wrong = [];
  let served = 0;
  let next = 0;
  await Promise.all(Array.from({length: 8}, async () => {
    while (next < paths.length) {
      const path = paths[next++];
      const [ours, theirs] = await Promise.all([fetch(base + path), fetch(live + path)]);
      await Promise.all([ours.body?.cancel(), theirs.body?.cancel()]);
      if (theirs.status === 200) served++;
      if (theirs.status === 200 && ours.status !== 200) wrong.push(`${path}: ours ${ours.status}`);
    }
  }));
  assert.deepEqual(wrong.sort(), []);
  assert.ok(served > 100, `the live site served ${served} media files`);
}, {timeout: 900_000});

test('fixed pages have the live title and the same search-engine rule', async () => {
  const pages = ['/', '/about', '/why-roofseal', '/metal-roofing-division', '/doors-frames-division', '/roof-covering', '/metal-roof-system', '/materials-from-bluescope-malaysia', '/catalogues', '/resources', '/blogs', '/blogs/articles', '/blogs/news', '/blogs/events', '/portfolio/metal-roof', '/portfolio/metal-doors-frames', '/career', '/contact-us', '/quote-list', '/privacy-policy', '/terms-and-conditions'];
  const hidden = (body) => /<meta name="robots" content="noindex/.test(body);
  const wrong = [];
  for (const path of pages) {
    const [ours, theirs] = await Promise.all([fetch(base + path).then((r) => r.text()), fetch(live + path).then((r) => r.text())]);
    if (titleOf(ours) !== titleOf(theirs)) wrong.push(`${path}: title "${titleOf(ours)}" vs live "${titleOf(theirs)}"`);
    // Kept out of search on purpose: an empty listing and a visitor's own quote list.
    if (!['/blogs/news', '/blogs/events', '/quote-list'].includes(path) && hidden(ours) !== hidden(theirs)) wrong.push(`${path}: noindex ${hidden(ours)} vs live ${hidden(theirs)}`);
  }
  assert.deepEqual(wrong, []);
}, {timeout: 120_000});
