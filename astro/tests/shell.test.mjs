import assert from 'node:assert/strict';
import {before, test} from 'node:test';
import {adminCookie, api, html} from './helpers.mjs';

const page = '/about';
let cookie;
before(async () => { cookie = await adminCookie(); });

test('header and footer carry the current links and contact details', async () => {
  const body = await html(page);
  for (const href of ['/about', '/why-roofseal', '/contact-us', '/quote-list', '/terms-and-conditions', '/privacy-policy'])
    assert.ok(body.includes(`href="${href}"`), href);
  assert.match(body, /enquiry@roofseal\.com\.my/);
  assert.match(body, /href="tel:\+60387234776"/);
  assert.match(body, /href="https:\/\/wa\.me\/60126388476\?text=Hi%2C%20I%20would%20like%20to%20enquire%20regarding%20Roofseal%20Products"/);
  assert.doesNotMatch(body, /data-emdash-ref/);
});

test('removing a menu item removes the link and the page still renders', async () => {
  const menu = await api(cookie, 'GET', '/menus/footer-quick');
  const career = menu.items.find((item) => item.label === 'Career');
  assert.ok(career, 'seeded menu is missing: run on a fresh local database');
  await api(cookie, 'DELETE', `/menus/footer-quick/items/${career.id}`);
  try {
    const body = await html(page);
    assert.doesNotMatch(body, /href="\/career"/);
    assert.match(body, /href="\/why-roofseal"/);
  } finally {
    await api(cookie, 'POST', '/menus/footer-quick/items', {type: 'custom', label: 'Career', customUrl: '/career', sortOrder: career.sort_order ?? career.sortOrder ?? 3});
  }
});
