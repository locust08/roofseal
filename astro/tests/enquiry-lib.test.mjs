import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {test} from 'node:test';
import {ENQUIRY_CONSENT, InvalidInput, readLimitedBody, requestHash, validateEnquiry} from '../src/lib/enquiry.ts';
import {enquiryClientAddress} from '../src/lib/client-address.ts';
import {allowedOrigins, publicOrigin} from '../src/lib/public-origin.ts';

const uuid = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e';
const contact = {reference: uuid, kind: 'contact', name: '  Ada Lovelace ', email: 'ADA@Example.com', phone: '+60 12-345 6789', company: 'Analytical', message: 'Hello there', enquiryType: 'General Enquiry', consent: true, website: ''};
const quote = {...contact, kind: 'quote', enquiryType: undefined, state: 'Selangor', projectType: 'Residential', productSlugs: ['b-roof', 'a-roof', 'b-roof']};
const bad = (data, label) => assert.throws(() => validateEnquiry(data), InvalidInput, label);

test('valid contact and quote are accepted, trimmed and normalised', () => {
  const c = validateEnquiry(contact);
  assert.equal(c.name, 'Ada Lovelace');
  assert.equal(c.email, 'ada@example.com');
  assert.deepEqual(c.productSlugs, []);
  const q = validateEnquiry(quote);
  assert.deepEqual(q.productSlugs, ['a-roof', 'b-roof']);
  assert.equal(q.enquiryType, '');
  assert.equal(q.state, 'Selangor');
});

test('every invalid field is refused', () => {
  bad({...contact, reference: 'nope'}, 'reference');
  bad({...contact, reference: '3f2b8c1e-4d5a-1b6c-8d7e-9f0a1b2c3d4e'}, 'not v4');
  bad({...contact, consent: false}, 'consent');
  bad({...contact, website: 'spam'}, 'honeypot');
  bad({...contact, email: 'a@b'}, 'email');
  bad({...contact, phone: 'abc'}, 'phone letters');
  bad({...contact, phone: '+(1) 2-3'}, 'phone digits');
  bad({...quote, productSlugs: []}, 'quote without products');
  bad({...contact, productSlugs: ['a']}, 'contact with products');
  bad({...quote, productSlugs: Array.from({length: 26}, (_, i) => `p${i}`)}, 'too many');
  bad({...quote, productSlugs: ['A B']}, 'slug');
  bad({...contact, enquiryType: 'Nope'}, 'enquiry type');
  bad({...quote, projectType: 'Nope'}, 'project type');
  bad({...contact, name: 'A\u0001da'}, 'control character');
  bad({...contact, name: 'A'}, 'short name');
  bad({...contact, message: 'Hi'}, 'short message');
  bad([], 'array');
  bad(null, 'null');
});

const request = (text) => new Request('https://x.test/', {method: 'POST', body: text});
test('the body limit is 16 KiB', async () => {
  const exact = JSON.stringify({a: 'x'.repeat(16384 - 8)});
  assert.equal(new TextEncoder().encode(exact).length, 16384);
  assert.deepEqual(Object.keys(await readLimitedBody(request(exact))), ['a']);
  await assert.rejects(readLimitedBody(request(exact + ' ')), RangeError);
  await assert.rejects(readLimitedBody(request('{nope')), InvalidInput);
});

test('the request hash follows the content', () => {
  const a = validateEnquiry(contact);
  assert.equal(requestHash(a), requestHash(validateEnquiry(contact)));
  assert.notEqual(requestHash(a), requestHash(validateEnquiry({...contact, message: 'Hello there!'})));
  assert.match(requestHash(a), /^[a-f0-9]{64}$/);
});

test('the signed proxy address is trusted, nothing else is', () => {
  const secret = 's3cret';
  const now = 1_800_000_000_000;
  const signed = (address, time, mutate = (s) => s) => new Request('https://x.test/api/submit-enquiry?a=1', {method: 'POST', headers: {
    'x-roofseal-client-ip': address, 'x-roofseal-proxy-time': String(time),
    'x-roofseal-proxy-signature': mutate(createHmac('sha256', secret).update(`${time}\n${address}\nPOST\n/api/submit-enquiry?a=1`).digest('hex')),
    'x-real': '9.9.9.9',
  }});
  const env = {ROOFSEAL_PROXY_SECRET: secret};
  assert.equal(enquiryClientAddress(signed('203.0.113.7', now), env, now), '203.0.113.7');
  assert.equal(enquiryClientAddress(signed('203.0.113.7', now, (s) => s.replace(/^./, s[0] === 'a' ? 'b' : 'a')), env, now), 'shared');
  assert.equal(enquiryClientAddress(signed('203.0.113.7', now - 300_001), env, now), 'shared');
  assert.equal(enquiryClientAddress(signed('not-an-ip', now), env, now), 'shared');
  assert.equal(enquiryClientAddress(signed('203.0.113.7', now), {}, now), 'shared');
  assert.equal(enquiryClientAddress(new Request('https://x.test/', {headers: {'x-real': '9.9.9.9'}}), {ENQUIRY_IP_HEADER: 'x-real'}, now), '9.9.9.9');
  assert.equal(enquiryClientAddress(new Request('https://x.test/', {headers: {'x-real': '9.9.9.9'}}), {}, now), 'shared');
});

test('the public origin must be configured outside development', () => {
  assert.equal(publicOrigin('https://roofseal.example/path', 'https://w.workers.dev', false), 'https://roofseal.example');
  assert.equal(publicOrigin(undefined, 'https://w.workers.dev', false), null);
  assert.equal(publicOrigin(undefined, 'http://localhost:4322', true), 'http://localhost:4322');
  assert.deepEqual(allowedOrigins({EMDASH_SITE_URL: 'https://roofseal.example', ENQUIRY_ALLOWED_ORIGINS: ' https://a.test , https://b.test'}, 'https://w.workers.dev', false), ['https://roofseal.example', 'https://a.test', 'https://b.test']);
  assert.equal(allowedOrigins({}, 'https://w.workers.dev', false), null);
  assert.equal(ENQUIRY_CONSENT, 'I agree to Roofseal collecting and using my information to respond to this enquiry.');
});
