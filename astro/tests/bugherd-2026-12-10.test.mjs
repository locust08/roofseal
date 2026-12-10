import assert from 'node:assert/strict';
import {test} from 'node:test';
import {html} from './helpers.mjs';

const count = (page, pattern) => (page.match(pattern) ?? []).length;

test('#97 both pages show the four testimonials, and the ESG section is gone', async () => {
  for (const path of ['/', '/about']) {
    const page = await html(path);
    assert.ok(page.includes('What Our Customers Say'), path);
    for (const name of ['Russel Looker', 'Ricard Foo', 'Zulkifli Mohd Salleh', 'James Ong']) assert.ok(page.includes(name), `${path} ${name}`);
  }
  assert.ok(!(await html('/about')).includes('ESG Commitment'));
});

test('#101 the milestones are the client’s eight', async () => {
  const page = await html('/about');
  for (const text of ['Expanded into manufacturing of metal door frames', 'Obtained ISO 9001:2015 certification', 'ISO Product Certification License', 'nationwide']) assert.ok(page.includes(text), text);
  assert.ok(!page.includes('>2005<'));
});

test('#104 the footer names the group and has no registration number', async () => {
  const page = await html('/');
  assert.ok(page.includes('© 2026 Roofseal Group of Companies | All rights reserved.'));
  assert.ok(!page.includes('0209374K'));
});

test('#106 there is a WhatsApp button and a Contact Us button', async () => {
  const page = await html('/about');
  assert.match(page, /aria-label="Contact Roofseal on WhatsApp" aria-expanded="false"/);
  assert.match(page, /class="contact-float" href="\/contact-us"/);
});

test('#111 24 photo cards, then 50 projects listed by name; metal roof has no table', async () => {
  const doors = await html('/portfolio/metal-doors-frames');
  assert.equal(count(doors, /<article/g), 24);
  assert.equal(count(doors, /<td>20\d\d<\/td>/g), 50);
  assert.ok(doors.includes('Desa Park City, Kuala Lumpur · 2021'));
  assert.ok(!(await html('/portfolio/metal-roof')).includes('<table'));
});

test('#106 each WhatsApp contact carries the preset message', async () => {
  const page = await html('/about');
  for (const number of ['60126388476', '60127519281', '60122275383']) {
    assert.ok(page.includes(`https://wa.me/${number}?text=Hi%2C%20I%20would%20like%20to%20enquire%20regarding%20Roofseal%20Products`), number);
  }
});
