import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {parseGzipKiB} from '../scripts/check-bundle.mjs';

const OUTPUT = 'Total Upload: 19717.45 KiB / gzip: 5403.68 KiB\n';
const run = (args, text = OUTPUT) => {
  const file = join(mkdtempSync(join(tmpdir(), 'bundle-')), 'out.txt');
  writeFileSync(file, text);
  return spawnSync('node', ['scripts/check-bundle.mjs', '--from-output', file, ...args], {cwd: new URL('..', import.meta.url), encoding: 'utf8'});
};

test('the gzip size is read from the wrangler line', () => {
  assert.equal(parseGzipKiB(OUTPUT), 5403.68);
  assert.throws(() => parseGzipKiB('nothing here'), /gzip/);
});

test('a bundle over the limit fails and one under it passes with a paid-plan note', () => {
  const over = run(['--limit-kib', '5000']);
  assert.equal(over.status, 1);
  assert.match(over.stderr + over.stdout, /5404|5403\.68/);
  const under = run([]);
  assert.equal(under.status, 0);
  assert.match(under.stdout, /Workers Paid/);
});

test('a bundle under the free-plan limit prints no paid-plan note', () => {
  const small = run([], 'Total Upload: 900.00 KiB / gzip: 300.12 KiB\n');
  assert.equal(small.status, 0);
  assert.doesNotMatch(small.stdout, /Workers Paid/);
});
