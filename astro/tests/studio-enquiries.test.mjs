import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {after, before, test} from 'node:test';
import {adminCookie, api, base, listAll, sqlLocal} from './helpers.mjs';

let admin, product;
const made = [];
// A request that follows a slow command can land on a keep-alive connection the dev server has just closed; every request here is safe to repeat.
const send = async (url, init) => { try { return await fetch(url, init); } catch (e) { if (e.cause?.code !== 'ECONNRESET' && e.cause?.code !== 'UND_ERR_SOCKET') throw e; return fetch(url, init); } };
const enquiry = (extra = {}) => ({reference: randomUUID(), kind: 'contact', name: 'Studio Tester', email: 'studio@example.test', phone: '0123456789', company: 'Studio Co', message: 'Please call me', enquiryType: 'General Enquiry', consent: true, website: '', ...extra});
async function submit(body) {
  sqlLocal('DELETE FROM rf_enquiry_limits');
  const r = await send(base + '/api/submit-enquiry', {method: 'POST', headers: {origin: base, 'content-type': 'application/json'}, body: JSON.stringify(body)});
  assert.equal(r.status, 201, await r.clone().text());
  made.push(body.reference);
  return sqlLocal(`SELECT id FROM rf_enquiries WHERE reference = '${body.reference}'`)[0].id;
}
const row = (id) => sqlLocal(`SELECT * FROM rf_enquiries WHERE id = ${id}`)[0];
const get = (path, cookie) => send(base + path, {headers: cookie ? {cookie} : {}, redirect: 'manual'});
const act = (id, fields, {cookie = admin, origin = base} = {}) => send(`${base}/studio/enquiries/${id}`, {
  method: 'POST', redirect: 'manual',
  headers: {...(cookie ? {cookie} : {}), ...(origin ? {origin} : {}), 'content-type': 'application/x-www-form-urlencoded'},
  body: new URLSearchParams(fields).toString(),
});
const setRole = (role) => sqlLocal(`UPDATE users SET role = ${role} WHERE email = 'dev@emdash.local'`);

before(async () => {
  admin = await adminCookie();
  product = (await listAll(admin, '/content/products')).find((p) => p.status === 'published');
});
after(() => {
  setRole(50);
  for (const reference of made) sqlLocal(`DELETE FROM rf_enquiries WHERE reference = '${reference}'`);
  sqlLocal('DELETE FROM rf_enquiry_limits');
});

test('a visitor gets nothing, on the list, a detail page or an action', async () => {
  const id = await submit(enquiry({name: 'Hidden Person'}));
  for (const path of ['/studio/enquiries', `/studio/enquiries/${id}`]) {
    const r = await get(path);
    assert.equal(r.status, 403, path);
    assert.doesNotMatch(await r.text(), /Hidden Person/);
  }
  assert.equal((await act(id, {action: 'delete'}, {cookie: ''})).status, 403);
  assert.equal(row(id).status, 'new');
});

test('an editor is refused everywhere and changes nothing', async () => {
  const id = await submit(enquiry({name: 'Editor Blocked'}));
  setRole(40);
  try {
    for (const path of ['/studio/enquiries', `/studio/enquiries/${id}`]) {
      const r = await get(path, admin);
      assert.equal(r.status, 403, path);
      assert.doesNotMatch(await r.text(), /Editor Blocked/);
    }
    assert.equal((await act(id, {action: 'update', status: 'closed', internal_notes: 'x'})).status, 403);
    assert.equal((await act(id, {action: 'delete'})).status, 403);
  } finally { setRole(50); }
  assert.equal(row(id).status, 'new');
  assert.equal(row(id).internal_notes, '');
});

test('an admin sees the list, uncached and kept out of search, with filters and paging', async () => {
  const a = await submit(enquiry({name: 'List Contact'}));
  const b = await submit(enquiry({kind: 'quote', enquiryType: undefined, state: 'Johor', projectType: 'Industrial', productSlugs: [product.slug], name: 'List Quote'}));
  sqlLocal(`UPDATE rf_enquiries SET status = 'closed' WHERE id = ${a}`);
  const r = await get('/studio/enquiries', admin);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('cache-control'), /no-store/);
  const page = await r.text();
  assert.match(page, /<meta name="robots" content="noindex/);
  assert.ok(page.includes('List Contact') && page.includes('List Quote'));
  assert.ok(page.includes(`/studio/enquiries/${a}`));
  const closed = await (await get('/studio/enquiries?status=closed', admin)).text();
  assert.ok(closed.includes('List Contact') && !closed.includes('List Quote'));
  const quotes = await (await get('/studio/enquiries?kind=quote', admin)).text();
  assert.ok(quotes.includes('List Quote') && !quotes.includes('List Contact'));
  assert.equal((await get('/studio/enquiries?page=99', admin)).status, 200);
  assert.equal((await get('/studio/enquiries?status=bogus', admin)).status, 200);
  assert.ok(b);
});

test('the detail page shows every submitted field, the products and the delivery state', async () => {
  const id = await submit(enquiry({kind: 'quote', enquiryType: undefined, state: 'Johor', projectType: 'Industrial', projectLocation: 'Pasir Gudang', estimatedRequirements: '500 sqm', productSlugs: [product.slug], name: 'Detail Person'}));
  const r = await get(`/studio/enquiries/${id}`, admin);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('cache-control'), /no-store/);
  const page = await r.text();
  for (const text of ['Detail Person', 'studio@example.test', '0123456789', 'Studio Co', 'Johor', 'Industrial', 'Pasir Gudang', '500 sqm', 'Please call me', product.data.title, 'I agree to Roofseal']) assert.ok(page.includes(text), text);
  assert.ok(page.includes(`href="/products/${product.slug}"`));
  assert.match(page, /pending/);
  assert.equal((await get('/studio/enquiries/999999', admin)).status, 404);
  assert.equal((await get('/studio/enquiries/abc', admin)).status, 404);
});

test('an admin sets the status and notes; nothing else can be changed', async () => {
  const id = await submit(enquiry({name: 'Status Person'}));
  const r = await act(id, {action: 'update', status: 'in-progress', internal_notes: 'Called back', name: 'Changed', message: 'Changed', email_status: 'sent'});
  assert.equal(r.status, 303);
  const saved = row(id);
  assert.equal(saved.status, 'in-progress');
  assert.equal(saved.internal_notes, 'Called back');
  assert.equal(saved.name, 'Status Person');
  assert.equal(saved.message, 'Please call me');
  assert.equal(saved.email_status, 'pending');
  assert.match(await (await get(`/studio/enquiries/${id}`, admin)).text(), /Called back/);
  assert.equal((await act(id, {action: 'update', status: 'nonsense', internal_notes: ''})).status, 400);
  assert.equal((await act(id, {action: 'update', status: 'closed', internal_notes: 'x'.repeat(5001)})).status, 400);
  assert.equal(row(id).status, 'in-progress');
});

test('a cross-origin or originless action from an admin is refused', async () => {
  const id = await submit(enquiry());
  assert.equal((await act(id, {action: 'update', status: 'closed', internal_notes: ''}, {origin: 'https://evil.test'})).status, 403);
  assert.equal((await act(id, {action: 'delete'}, {origin: null})).status, 403);
  assert.equal(row(id).status, 'new');
});

test('an admin can delete an enquiry', async () => {
  const id = await submit(enquiry({name: 'Delete Me'}));
  const r = await act(id, {action: 'delete'});
  assert.equal(r.status, 303);
  assert.equal(sqlLocal(`SELECT id FROM rf_enquiries WHERE id = ${id}`).length, 0);
  assert.ok(!(await (await get('/studio/enquiries', admin)).text()).includes('Delete Me'));
});

test('markup in a submission shows as written and never runs', async () => {
  const id = await submit(enquiry({name: 'Mark <i>Up</i>', message: '<script>alert(1)</script> & more'}));
  const detail = await (await get(`/studio/enquiries/${id}`, admin)).text();
  assert.ok(detail.includes('&lt;script&gt;alert(1)&lt;/script&gt; &amp; more'));
  assert.ok(!detail.includes('<script>alert'));
  const list = await (await get('/studio/enquiries', admin)).text();
  assert.ok(list.includes('Mark &lt;i&gt;Up&lt;/i&gt;'));
});
