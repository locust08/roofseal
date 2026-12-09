import assert from 'node:assert/strict';
import {before, test} from 'node:test';
import {adminCookie, base, html, live, mainText, titleOf, withEntry} from './helpers.mjs';

let cookie;
before(async () => { cookie = await adminCookie(); });

for (const path of ['/contact-us', '/quote-list']) {
  test(`${path} reads the same as the live page`, async () => {
    const [ours, theirs] = await Promise.all([html(path), (await fetch(live + path)).text()]);
    assert.equal(titleOf(ours), titleOf(theirs));
    assert.equal(mainText(ours), mainText(theirs));
  });
}

test('the contact page has its details, the form and the map', async () => {
  const page = await html('/contact-us');
  assert.match(page, /Semenyih, Selangor/);
  assert.match(page, /href="mailto:enquiry@roofseal\.com\.my"/);
  assert.match(page, /href="tel:\+60387234776"/);
  assert.match(page, /href="tel:\+60126388476"/);
  assert.match(page, /Weekdays/);
  for (const name of ['name', 'company', 'email', 'phone', 'enquiryType', 'message', 'website', 'consent']) assert.match(page, new RegExp(`name="${name}"`), name);
  for (const type of ['General Enquiry', 'Product Enquiry', 'Partnership / Business Enquiry', 'Other']) assert.ok(page.includes(type), type);
  assert.ok(page.includes('I agree to Roofseal collecting and using my information to respond to this enquiry.'));
  assert.match(page, /<iframe[^>]*maps\.google\.com/);
  assert.match(page, /enquiry-honeypot/);
});

test('an empty quote list shows its message and no form', async () => {
  const page = await html('/quote-list');
  assert.match(page, /Your quote list is empty/);
  assert.match(page, /Loading your selected products/);
  assert.match(page, /href="\/metal-roof-system"/);
  assert.doesNotMatch(page, /class="enquiry-form"/);
  assert.doesNotMatch(page, /NaN|undefined/);
});

test('editing the copy changes the right page; markup characters show as written', async () => {
  await withEntry(cookie, 'page_contact', 'contact', {contact_heading: 'Talk <b>now</b> & *more', quote_seo_title: 'Shortlist'}, async () => {
    const contact = await html('/contact-us');
    assert.match(contact, /Talk &lt;b&gt;now&lt;\/b&gt; &amp; \*more/);
    assert.equal(titleOf(contact), 'Contact Us | Roofseal');
    assert.equal(titleOf(await html('/quote-list')), 'Shortlist | Roofseal');
  });
  assert.match(await html('/contact-us'), /Talk to Our/);
});

test('a cleared copy entry shows the bundled text', async () => {
  await withEntry(cookie, 'page_contact', 'contact', {contact_heading: null, quote_empty_text: null, success_title: null}, async () => {
    assert.match(await html('/contact-us'), /Talk to Our/);
    assert.match(await html('/quote-list'), /Your quote list is empty/);
  });
});

test('a visitor gets no edit attributes', async () => {
  assert.doesNotMatch(await html('/contact-us'), /data-emdash-ref/);
  assert.ok(base);
});

test('the form mounts again once the saved draft is read, so selects and the checkbox take it', async () => {
  const source = await (await import('node:fs/promises')).readFile(new URL('../src/components/enquiry/EnquiryPage.tsx', import.meta.url), 'utf8');
  assert.match(source, /<EnquiryForm key=\{ready \?/);
});
