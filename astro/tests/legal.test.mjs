import assert from 'node:assert/strict';
import {before, test} from 'node:test';
import {adminCookie, html, live, mainText, titleOf, withEntry} from './helpers.mjs';

let cookie;
before(async () => { cookie = await adminCookie(); });

const documents = [['/privacy-policy', 'page_privacy', 'privacy', 7], ['/terms-and-conditions', 'page_terms', 'terms', 6]];

for (const [path, , , count] of documents) {
  test(`${path} reads the same as the live page and is not indexed`, async () => {
    const [ours, theirs] = await Promise.all([html(path), (await fetch(live + path)).text()]);
    assert.equal(titleOf(ours), titleOf(theirs));
    assert.equal(mainText(ours), mainText(theirs));
    assert.match(ours, /name="robots" content="noindex, nofollow"/);
    assert.equal((ours.match(/<h3[^>]*>\d+\. /g) ?? []).length, count);
  });
}

test('editing a section changes the page, and a blank line makes a new paragraph', async () => {
  const [path, collection, slug] = documents[0];
  await withEntry(cookie, collection, slug, {sections: [{title: 'Only section', paragraphs: 'First.\n\nSecond.'}]}, async () => {
    const page = await html(path);
    assert.match(page, /<h3[^>]*>1\. Only section<\/h3>/);
    assert.match(page, /<p[^>]*>First\.<\/p><p[^>]*>Second\.<\/p>/);
    assert.ok(!/<h3[^>]*>2\. /.test(page));
  });
  assert.equal(((await html(path)).match(/<h3[^>]*>\d+\. /g) ?? []).length, 7);
});

test('markup characters in a section are shown as written', async () => {
  const [path, collection, slug] = documents[1];
  await withEntry(cookie, collection, slug, {sections: [{title: 'A & B', paragraphs: '<script>alert(1)</script> *x'}]}, async () => {
    const page = await html(path);
    assert.match(page, /&lt;script&gt;alert\(1\)&lt;\/script&gt; \*x/);
    assert.match(page, /1\. A &amp; B/);
  });
});

test('a cleared page shows the bundled copy, and the draft notice stays', async () => {
  const [path, collection, slug] = documents[1];
  await withEntry(cookie, collection, slug, {sections: null, intro: null}, async () => {
    const page = await html(path);
    assert.match(page, /Draft for client review/);
    assert.equal((page.match(/<h3[^>]*>\d+\. /g) ?? []).length, 6);
  });
});
