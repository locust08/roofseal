import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {before, test} from 'node:test';
import {promisify} from 'node:util';
import {adminCookie, base} from './helpers.mjs';

const content = JSON.parse(readFileSync(new URL('../../.data/migration-source/content.json', import.meta.url), 'utf8'));
before(async () => {
  await adminCookie();
  await promisify(execFile)('node', ['scripts/migrate.mjs'], {cwd: new URL('..', import.meta.url), env: {...process.env, BASE: base}});
}, {timeout: 900_000});

test('every published product, category and blog address answers 200 and every draft 404', async () => {
  const routes = [
    ...content.products.map((r) => ['/products/', r]),
    ...content.categories.map((r) => ['/categories/', r]),
    ...content.resources.filter((r) => r.type === 'article').map((r) => ['/blogs/', r]),
  ];
  const wrong = [];
  for (const [prefix, record] of routes) {
    const expected = record._status === 'published' ? 200 : 404;
    const {status} = await fetch(base + prefix + encodeURIComponent(record.slug));
    if (status !== expected) wrong.push(`${prefix}${record.slug}: ${status}, expected ${expected}`);
  }
  assert.deepEqual(wrong, []);
}, {timeout: 600_000});
