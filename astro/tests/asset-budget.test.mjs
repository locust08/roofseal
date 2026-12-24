// Page weight budgets for the bundled files, so a heavy one cannot slip back in.
import assert from 'node:assert/strict';
import {readdirSync, readFileSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../public/', import.meta.url));
const copies = JSON.parse(readFileSync(new URL('../src/content/optimized-images.json', import.meta.url), 'utf8'));
const files = readdirSync(join(root, 'sites'), {recursive: true}).map((entry) => join(root, 'sites', entry));
const served = (file) => '/' + relative(root, file);

test('every picture over 200 KB has a lighter copy the pages use', () => {
  const heavy = files.filter((file) => /\.(png|jpe?g)$/i.test(file) && statSync(file).size >= 200_000 && !copies[served(file)]);
  assert.deepEqual(heavy.map(served), [], 'run: node scripts/optimize-images.mjs');
});

test('each video is under 8 MB', () => {
  const heavy = files.filter((file) => /\.(mp4|webm)$/i.test(file) && statSync(file).size > 8_000_000);
  assert.deepEqual(heavy.map(served), []);
});
