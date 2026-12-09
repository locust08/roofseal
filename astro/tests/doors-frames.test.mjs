import assert from 'node:assert/strict';
import {before, test} from 'node:test';
import {adminCookie, api, html, live, mainText, titleOf, withEntry} from './helpers.mjs';

let cookie;
before(async () => { cookie = await adminCookie(); });

test('Doors & Frames reads the same as the live page', async () => {
  const [ours, theirs] = await Promise.all([html('/doors-frames-division'), (await fetch(`${live}/doors-frames-division`)).text()]);
  assert.equal(titleOf(ours), titleOf(theirs));
  assert.equal(mainText(ours), mainText(theirs));
});

test('both category cards link to their categories', async () => {
  const page = await html('/doors-frames-division');
  assert.match(page, /href="\/categories\/metal-door-frames"/);
  assert.match(page, /href="\/categories\/fire-rated-doors-supplier-malaysia"/);
});

test('a card whose category is a draft is not shown', async () => {
  await api(cookie, 'POST', '/content/categories/fire-rated-doors-supplier-malaysia/unpublish', {});
  try {
    const page = await html('/doors-frames-division');
    assert.ok(!page.includes('Fire Rated Door'));
    assert.match(page, /Metal Door Frame/);
  } finally { await api(cookie, 'POST', '/content/categories/fire-rated-doors-supplier-malaysia/publish', {}); }
  assert.match(await html('/doors-frames-division'), /Fire Rated Door/);
});

test('editing the intro and a card title changes the page', async () => {
  await withEntry(cookie, 'page_doors_frames', 'doors-frames', {intro_text: 'First para.\n\nSecond para.', categories: [{title: 'Frames', category: 'metal-door-frames'}, {title: 'Doors', category: 'fire-rated-doors-supplier-malaysia'}]}, async () => {
    const page = await html('/doors-frames-division');
    assert.match(page, /<p[^>]*>First para\.<\/p><p[^>]*>Second para\.<\/p>/);
    assert.match(page, /<h3>Frames<\/h3>/);
  });
});
