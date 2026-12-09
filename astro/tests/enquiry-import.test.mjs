import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {sqlLocal} from './helpers.mjs';
import {enquiryImportSql, sqlLiteral} from '../scripts/lib/enquiry-sql.mjs';
import {ENQUIRY_TABLE_SQL} from '../src/lib/enquiry-store.ts';

// Invented people and text only.
const row = (n, extra = {}) => ({
  id: n, reference: `IMPORT-TEST-${n}`, request_hash: `hash${n}`, kind: n % 2 ? 'contact' : 'quote', name: `Person ${n}`, email: `p${n}@example.test`,
  phone: '012 000 000' + n, company: null, message: `Message ${n}`, consent_at: '2026-10-01T02:03:04.000Z', consent_text: 'I agree.', status: 'new',
  internal_notes: null, email_delivery_status: 'pending', email_delivery_attempts: 0, email_delivery_last_attempt_at: null, email_delivery_next_attempt_at: null,
  email_delivery_last_error: null, email_delivery_provider_id: null, sheet_delivery_status: 'pending', sheet_delivery_attempts: 0, sheet_delivery_last_attempt_at: null,
  sheet_delivery_next_attempt_at: null, sheet_delivery_last_error: null, sheet_delivery_provider_id: null, updated_at: '2026-10-02T00:00:00.000Z', created_at: '2026-10-01T02:03:04.000Z',
  enquiry_type: null, state: null, project_type: null, project_location: null, estimated_requirements: null, ...extra,
});
const fixture = {
  enquiries: [
    row(1),
    row(2, {status: 'closed', internal_notes: "Called back; it's done\nsecond line", message: "It's 5% off — “quoted”\nline two"}),
    row(3, {email_delivery_status: 'failed', email_delivery_attempts: 3, email_delivery_last_error: 'timeout', created_at: '2026-09-30T00:00:00.000Z'}),
    row(4, {status: 'in-progress', enquiry_type: 'Product Enquiry', state: 'Johor'}),
  ],
  products: [
    {_parent_id: 2, _order: 2, title: 'Second', slug: 'second'},
    {_parent_id: 2, _order: 1, title: 'First', slug: 'first'},
    {_parent_id: 4, _order: 1, title: 'Only', slug: null},
  ],
};

test('sqlLiteral quotes text, keeps unicode and newlines, and writes null and numbers plainly', () => {
  assert.equal(sqlLiteral(null), 'NULL');
  assert.equal(sqlLiteral(undefined), 'NULL');
  assert.equal(sqlLiteral(3), '3');
  assert.equal(sqlLiteral("it's"), "'it''s'");
  assert.equal(sqlLiteral('a\nb “c”'), "'a\nb “c”'");
  assert.throws(() => sqlLiteral('a\u0000b'), /NUL/);
  assert.throws(() => sqlLiteral(Infinity), /number/);
});

test('the table statements come from the same list the site uses', () => {
  assert.equal(ENQUIRY_TABLE_SQL.length, 2);
  assert.ok(enquiryImportSql(fixture).startsWith(ENQUIRY_TABLE_SQL[0]));
});

test('importing twice stores each enquiry once, with notes, delivery state, times and product order kept', () => {
  const dir = mkdtempSync(join(tmpdir(), 'enq-'));
  const file = join(dir, 'export.json');
  writeFileSync(file, JSON.stringify(fixture));
  const run = () => JSON.parse(execFileSync('node', ['scripts/import-enquiries.mjs', '--local', '--file', file], {cwd: new URL('..', import.meta.url), encoding: 'utf8'}).trim().split('\n').at(-1));
  try {
    sqlLocal(ENQUIRY_TABLE_SQL[0]);
    sqlLocal("DELETE FROM rf_enquiries WHERE reference LIKE 'IMPORT-TEST-%'");
    const first = run();
    assert.deepEqual(first, {enquiries: 4, byStatus: {new: 2, closed: 1, 'in-progress': 1}, byKind: {contact: 2, quote: 2}, stored: 4, missing: 0});
    run();
    const rows = sqlLocal("SELECT * FROM rf_enquiries WHERE reference LIKE 'IMPORT-TEST-%' ORDER BY reference");
    assert.equal(rows.length, 4);
    const two = rows[1];
    assert.equal(two.status, 'closed');
    assert.equal(two.internal_notes, "Called back; it's done\nsecond line");
    assert.equal(two.message, "It's 5% off — “quoted”\nline two");
    assert.deepEqual(JSON.parse(two.products), [{title: 'First', slug: 'first'}, {title: 'Second', slug: 'second'}]);
    assert.equal(two.company, '');
    assert.equal(rows[2].email_status, 'failed');
    assert.equal(rows[2].email_attempts, 3);
    assert.equal(rows[2].email_last_error, 'timeout');
    assert.equal(rows[2].created_at, '2026-09-30T00:00:00.000Z');
    assert.equal(rows[0].consent_at, '2026-10-01T02:03:04.000Z');
    assert.deepEqual(JSON.parse(rows[3].products), [{title: 'Only', slug: ''}]);
  } finally {
    sqlLocal("DELETE FROM rf_enquiries WHERE reference LIKE 'IMPORT-TEST-%'");
  }
});

test('a remote import is refused without ALLOW_REMOTE=yes and a dry run changes nothing', () => {
  const dir = mkdtempSync(join(tmpdir(), 'enq-'));
  const file = join(dir, 'export.json');
  writeFileSync(file, JSON.stringify(fixture));
  const attempt = (...args) => { try { return {out: execFileSync('node', ['scripts/import-enquiries.mjs', ...args, '--file', file], {cwd: new URL('..', import.meta.url), encoding: 'utf8', env: {...process.env, ALLOW_REMOTE: ''}, stdio: ['ignore', 'pipe', 'pipe']})}; } catch (e) { return {err: String(e.stderr)}; } };
  assert.match(attempt('--remote').err, /ALLOW_REMOTE/);
  const dry = attempt('--local', '--dry-run');
  assert.ok(dry.out, 'dry run succeeds');
  assert.equal(sqlLocal("SELECT count(*) AS n FROM rf_enquiries WHERE reference LIKE 'IMPORT-TEST-%'")[0].n, 0);
});

test('the export reads enquiries and their products from a database file, read-only, and prints counts only', async () => {
  const {DatabaseSync} = await import('node:sqlite');
  const {readFileSync} = await import('node:fs');
  const dir = mkdtempSync(join(tmpdir(), 'enq-'));
  const db = new DatabaseSync(join(dir, 'source.db'));
  db.exec('CREATE TABLE enquiries (id INTEGER PRIMARY KEY, reference TEXT, kind TEXT, status TEXT, name TEXT); CREATE TABLE enquiries_products (_parent_id INTEGER, _order INTEGER, title TEXT, slug TEXT);');
  db.exec("INSERT INTO enquiries VALUES (1, 'R1', 'quote', 'new', 'Invented Person'); INSERT INTO enquiries_products VALUES (1, 1, 'Sheet', 'sheet');");
  db.close();
  const out = join(dir, 'export.json');
  const printed = execFileSync('node', ['scripts/export-enquiries.mjs', '--local', join(dir, 'source.db')], {cwd: new URL('..', import.meta.url), encoding: 'utf8', env: {...process.env, ENQUIRY_EXPORT_FILE: out}});
  assert.deepEqual(JSON.parse(printed), {enquiries: 1, byStatus: {new: 1}, byKind: {quote: 1}});
  assert.ok(!printed.includes('Invented Person'));
  const saved = JSON.parse(readFileSync(out, 'utf8'));
  assert.equal(saved.enquiries[0].reference, 'R1');
  assert.equal(saved.products[0].slug, 'sheet');
});

test('the import fails loudly when a row did not reach the database', () => {
  const dir = mkdtempSync(join(tmpdir(), 'enq-'));
  const file = join(dir, 'export.json');
  // A row without a reference is refused by the table; INSERT OR IGNORE hides that, so the check afterwards must catch it.
  writeFileSync(file, JSON.stringify({enquiries: [row(9, {reference: null})], products: []}));
  const result = spawnSync('node', ['scripts/import-enquiries.mjs', '--local', '--file', file], {cwd: new URL('..', import.meta.url), encoding: 'utf8'});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /not stored/i);
});
