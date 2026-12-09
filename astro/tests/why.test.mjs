import assert from 'node:assert/strict';
import {before, test} from 'node:test';
import {adminCookie, html, live, mainText, titleOf, withEntry} from './helpers.mjs';

let cookie;
before(async () => { cookie = await adminCookie(); });

test('Why Roofseal reads the same as the live page', async () => {
  const [ours, theirs] = await Promise.all([html('/why-roofseal'), (await fetch(`${live}/why-roofseal`)).text()]);
  assert.equal(titleOf(ours), titleOf(theirs));
  assert.equal(mainText(ours), mainText(theirs));
});

test('the banner and card icons are shown', async () => {
  const page = await html('/why-roofseal');
  assert.match(page, /dekstop-banner-why-roofseal|\/_emdash\/api\/media\/file\//);
  assert.equal((page.match(/data-benefit="/g) ?? []).length, 9);
});

test('editing a benefit and the intro changes the page', async () => {
  const entry = await (await fetch(new URL('/why-roofseal', 'http://localhost:4322'))).text();
  assert.ok(entry.includes('Quality Materials'));
  await withEntry(cookie, 'page_why', 'why', {intro_heading: 'Why we are *different*', benefits: Array.from({length: 9}, (_, i) => ({title: `Reason ${i + 1}`, text: `Because ${i + 1}`, icon: 'quality-materials'}))}, async () => {
    const page = await html('/why-roofseal');
    assert.match(page, /Reason 9/);
    assert.match(page, /<em[^>]*>(<[^>]+>)*different/);
    assert.ok(!page.includes('Quality Materials'));
  });
});

test('text with markup characters is shown as written', async () => {
  await withEntry(cookie, 'page_why', 'why', {intro_text: 'A & B <i>x</i> *y'}, async () => {
    assert.match(await html('/why-roofseal'), /A &amp; B &lt;i&gt;x&lt;\/i&gt; \*y/);
  });
});

test('a cleared page entry shows the bundled content', async () => {
  await withEntry(cookie, 'page_why', 'why', {intro_heading: null, benefits: null}, async () => {
    const page = await html('/why-roofseal');
    assert.equal((page.match(/data-benefit="/g) ?? []).length, 9);
    assert.match(page, /Built on/);
  });
});
