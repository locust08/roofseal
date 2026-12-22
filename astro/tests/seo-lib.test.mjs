import assert from 'node:assert/strict';
import {test} from 'node:test';
import {breadcrumbLd, canonicalUrl, describe, jsonLd, metaTitle, organizationLd, slugProblem, redirectPath, summarize} from '../src/lib/seo.ts';

const origin = 'https://example.test';

test('a title names the brand once', () => {
  assert.equal(metaTitle('About Us'), 'About Us | Roofseal');
  assert.equal(metaTitle('Best Roof Capping | Roofseal'), 'Best Roof Capping | Roofseal');
  assert.equal(metaTitle('Fire Retardant Foil | Roofseal Malaysia'), 'Fire Retardant Foil | Roofseal Malaysia');
});

test('a summary is cut at a word, without markup or line breaks', () => {
  assert.equal(summarize('Short  text\nhere.'), 'Short text here.');
  const cut = summarize('word '.repeat(100));
  assert.ok(cut.length <= 160 && cut.endsWith('word…'), cut);
  assert.equal(summarize('  '), undefined);
});

test('a canonical address is absolute, without query or extra slashes', () => {
  assert.equal(canonicalUrl(origin, '/about/'), `${origin}/about`);
  assert.equal(canonicalUrl(origin, '//about'), `${origin}/about`);
  assert.equal(canonicalUrl(origin, '/'), `${origin}/`);
  assert.equal(canonicalUrl(origin, '/about', '/other'), `${origin}/other`);
  assert.equal(canonicalUrl(origin, '/about', 'https://elsewhere.test/x'), 'https://elsewhere.test/x');
});

test('slash variants redirect to one address, keeping the query; admin and files are left alone', () => {
  assert.equal(redirectPath('/about/', '?utm_source=x'), '/about?utm_source=x');
  assert.equal(redirectPath('//about', ''), '/about');
  assert.equal(redirectPath('/about', ''), null);
  assert.equal(redirectPath('/', ''), null);
  assert.equal(redirectPath('/_emdash/admin/', ''), null);
});

test('structured data cannot close its script element', () => {
  assert.ok(!jsonLd({name: '</script><b>'}).includes('</script>'));
});

test('breadcrumbs are numbered from Home, with page-relative addresses', () => {
  const ld = breadcrumbLd([{label: 'Blogs', href: '/blogs'}, {label: 'Post'}]);
  assert.deepEqual(ld.itemListElement.map((i) => [i.position, i.name, i.item]), [[1, 'Home', '/'], [2, 'Blogs', '/blogs'], [3, 'Post', undefined]]);
});

test('the organisation carries only the facts it is given', () => {
  const ld = organizationLd(origin, {email: 'a@b.test', phone_office: '+(6)03-8723 4776', facebook_url: 'https://f.test', linkedin_url: ''});
  assert.equal(ld['@id'], `${origin}/#organization`);
  assert.deepEqual(ld.sameAs, ['https://f.test']);
  assert.equal(ld.telephone, '+603-8723 4776');
});

test('a slug must be lowercase words joined by hyphens', () => {
  assert.equal(slugProblem('roofseal-deck762'), null);
  for (const bad of ['Roof', 'a b', 'a/b', 'a--b', '-a', 'a_b', 'caf%C3%A9']) assert.ok(slugProblem(bad), bad);
});

test('an editor description is kept; the boilerplate one gives way to the page text', () => {
  assert.equal(describe('Written by hand.', 'Page text.'), 'Written by hand.');
  assert.equal(describe('Metal roofing, doors and frames manufacturer in Malaysia.', '', 'Page text.'), 'Page text.');
  assert.equal(describe(undefined), 'Metal roofing, doors and frames manufacturer in Malaysia.');
});
