import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {after, before, beforeEach, test} from 'node:test';
import {adminCookie, api, base, listAll, sqlLocal} from './helpers.mjs';

const URL_ = base + '/api/submit-enquiry';
let cookie, product;
// The dev server closes idle keep-alive sockets; one retry on a reset is safe because the route answers a repeat with 200.
const send = async (init) => { try { return await fetch(URL_, init); } catch (e) { if (e.cause?.code !== 'ECONNRESET' && e.cause?.code !== 'UND_ERR_SOCKET') throw e; return fetch(URL_, init); } };
const post = (body, {origin = base, type = 'application/json', headers = {}} = {}) => send({method: 'POST', headers: {...(origin ? {origin} : {}), 'content-type': type, ...headers}, body: typeof body === 'string' ? body : JSON.stringify(body)});
const contact = (extra = {}) => ({reference: randomUUID(), kind: 'contact', name: 'QA Contact', email: 'qa@example.test', phone: '0123456789', company: 'QA Co', message: 'Hello, testing', enquiryType: 'General Enquiry', consent: true, website: '', ...extra});
const quote = (extra = {}) => contact({kind: 'quote', enquiryType: undefined, state: 'Selangor', projectType: 'Residential', productSlugs: [product.slug], ...extra});
const rows = (reference) => sqlLocal(`SELECT * FROM rf_enquiries WHERE reference = '${reference}'`);
const created = [];
const save = async (body, options) => { created.push(body.reference); return post(body, options); };
const clear = () => { sqlLocal('DELETE FROM rf_enquiry_limits'); };
const cleanUp = () => { for (const reference of created.splice(0)) sqlLocal(`DELETE FROM rf_enquiries WHERE reference = '${reference}'`); clear(); };

before(async () => {
  cookie = await adminCookie();
  product = (await listAll(cookie, '/content/products')).find((p) => p.status === 'published');
  await post(contact()); // creates the tables
  sqlLocal("DELETE FROM rf_enquiries WHERE name = 'QA Contact'");
});
beforeEach(clear);
after(cleanUp);

test('a contact is saved with pending delivery and the consent text', async () => {
  const body = contact();
  const response = await save(body);
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), {reference: body.reference});
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const [row] = rows(body.reference);
  assert.equal(row.status, 'new');
  assert.equal(row.kind, 'contact');
  assert.equal(row.email_status, 'pending');
  assert.equal(row.sheet_status, 'pending');
  assert.equal(row.email_attempts, 0);
  assert.equal(row.consent_text, 'I agree to Roofseal collecting and using my information to respond to this enquiry.');
  assert.equal(row.products, '[]');
});

test('a quote stores the product name and slug from the server', async () => {
  const body = quote({productSlugs: [product.slug]});
  assert.equal((await save(body)).status, 201);
  const [row] = rows(body.reference);
  assert.deepEqual(JSON.parse(row.products), [{title: product.data.title, slug: product.slug}]);
  assert.equal(row.project_type, 'Residential');
});

test('a repeat answers 200 with one row; two at once make one; a changed body conflicts', async () => {
  const body = contact();
  assert.equal((await save(body)).status, 201);
  assert.equal((await post(body)).status, 200);
  assert.equal(rows(body.reference).length, 1);
  assert.equal((await post({...body, message: 'Changed content'})).status, 409);
  const twin = contact();
  created.push(twin.reference);
  const statuses = (await Promise.all([post(twin), post(twin)])).map((r) => r.status).sort();
  assert.deepEqual(statuses, [200, 201]);
  assert.equal(rows(twin.reference).length, 1);
});

test('an unpublished or missing product is refused and nothing is stored', async () => {
  const gone = 'No longer available. Please update your quote list.';
  const missing = quote({productSlugs: ['no-such-product-slug']});
  const r1 = await save(missing);
  assert.equal(r1.status, 400);
  assert.match((await r1.json()).error, /no longer available/);
  assert.equal(rows(missing.reference).length, 0);
  await api(cookie, 'POST', `/content/products/${product.slug}/unpublish`, {});
  try {
    const hidden = quote();
    const r2 = await save(hidden, {headers: {cookie: cookie + '; emdash-edit-mode=true'}});
    assert.equal(r2.status, 400, gone);
    assert.equal(rows(hidden.reference).length, 0);
  } finally { await api(cookie, 'POST', `/content/products/${product.slug}/publish`, {}); }
});

test('invalid input, bots, big bodies, wrong type and wrong origin store nothing', async () => {
  for (const extra of [{email: 'a@b'}, {phone: 'abc'}, {consent: false}, {name: 'A'}, {website: 'spam'}, {enquiryType: 'Nope'}]) {
    const body = contact(extra);
    const response = await save(body);
    assert.equal(response.status, 400, JSON.stringify(extra));
    assert.match((await response.json()).error, /complete all required fields/);
    assert.equal(rows(body.reference).length, 0);
    clear();
  }
  assert.equal((await post(JSON.stringify({a: 'x'.repeat(16380)}) + '  ')).status, 413);
  assert.equal((await post(contact(), {type: 'text/plain'})).status, 415);
  const foreign = contact();
  assert.equal((await save(foreign, {origin: 'https://evil.test'})).status, 403);
  assert.equal((await save(foreign, {origin: null})).status, 403);
  assert.equal(rows(foreign.reference).length, 0);
  assert.equal((await fetch(URL_)).status, 405);
});

test('five submissions per window, then 429; saved ones stay retryable', async () => {
  const first = contact();
  assert.equal((await save(first)).status, 201);
  for (let i = 0; i < 4; i++) assert.equal((await save(contact())).status, 201);
  const sixth = await save(contact());
  assert.equal(sixth.status, 429);
  assert.equal(sixth.headers.get('retry-after'), '900');
  assert.equal((await post(first)).status, 200);
});
