import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseCsv, plan, toCsv} from '../scripts/lib/redirects-csv.mjs';

test('old addresses lose their trailing slash and become permanent rules', () => {
  const rows = parseCsv('source,destination\n/product/x/,/products/x\n/old.pdf,\n/a/,/a\n');
  assert.deepEqual(plan(rows, new Set()), [{source: '/product/x', destination: '/products/x', type: 301}]);
});

test('a source that already has a rule, and a repeated row, are left alone', () => {
  const rows = parseCsv('source,destination,type\n/x,/y,\n/z,/w,302\n/z,/w,302\n');
  assert.deepEqual(plan(rows, new Set(['/x'])), [{source: '/z', destination: '/w', type: 302}]);
});

test('a gone page needs no destination', () => {
  assert.deepEqual(plan(parseCsv('source,destination,type\n/x,,410\n'), new Set()), [{source: '/x', destination: '', type: 410}]);
});

test('addresses outside the site, and unknown types, are refused', () => {
  for (const csv of ['source,destination\n/x,https://elsewhere.test/\n', 'source,destination\n/x,//elsewhere.test\n', 'source,destination\nx,/y\n', 'source,destination,type\n/x,/y,200\n']) {
    assert.throws(() => plan(parseCsv(csv), new Set()), /row 2/i, csv);
  }
});

test('quoted values survive a round trip', () => {
  const rows = [{source: '/a,b', destination: '/say-"x"', type: '301'}];
  assert.deepEqual(parseCsv(toCsv(rows, ['source', 'destination', 'type'])), rows);
});
