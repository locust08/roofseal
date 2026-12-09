import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseQuoteItems} from '../src/lib/links.ts';

const item = (extra = {}) => ({id: 'a1', title: 'Sheet', slug: 'sheet', image: '', ...extra});
const parse = (items) => parseQuoteItems(JSON.stringify(items));

test('a saved list from the current site, with numeric ids, is still read', () => {
  assert.deepEqual(parse([item({id: 12})]), [item({id: '12'})]);
});

test('items for the same product collapse, whatever form their id takes', () => {
  assert.deepEqual(parse([item({id: 12}), item({id: 'ULID1'}), item({slug: 'other', id: 3})]).map((i) => i.slug), ['sheet', 'other']);
});

test('invalid items are dropped and the list is capped at 100', () => {
  assert.deepEqual(parse([item({slug: 'Bad Slug'}), item({image: 'https://evil.test/x.png'}), item({title: 5}), item({id: null})]), []);
  assert.equal(parse(Array.from({length: 130}, (_, i) => item({id: String(i), slug: `p${i}`}))).length, 100);
  assert.deepEqual(parseQuoteItems('nope'), []);
  assert.deepEqual(parseQuoteItems(null), []);
});
