// Copies the current site's content into .data/migration-source/ for scripts/migrate.mjs.
//   node scripts/export-source.mjs --local ../.data/roofseal.db
//   node scripts/export-source.mjs --live          (read-only SELECTs and public downloads)
// Accounts and enquiries are never read.
import {execFileSync} from 'node:child_process';
import {copyFile, mkdir, rm, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const out = resolve(root, '.data/migration-source');
const site = process.env.SITE ?? 'https://roofseal.sites.locus-t.com';
const TABLES = ['media', 'categories', 'categories_faqs', 'products', 'products_features', 'products_specifications', 'products_rels', 'resources', 'resources_materials', 'resources_rels', 'careers'];
const DRAFTABLE = ['categories', 'products', 'resources', 'careers'];
// Published entries that also have unpublished changes; the migration moves the published version.
const pending = (table) => `SELECT p.slug AS slug FROM ${table} p JOIN _${table}_v v ON v.parent_id = p.id AND v.latest = 1 WHERE p._status = 'published' AND v.version__status = 'draft'`;

const [mode, path] = process.argv.slice(2);
let query;
if (mode === '--local' && path) {
  const db = new DatabaseSync(resolve(path), {readOnly: true});
  query = (sql) => db.prepare(sql).all();
} else if (mode === '--live') {
  query = (sql) => {
    if (!/^SELECT /.test(sql)) throw new Error('Read-only export: ' + sql);
    const stdout = execFileSync('node_modules/.bin/wrangler', ['d1', 'execute', 'roofseal-preview-cms', '--remote', '--json', '--command', sql], {cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe']});
    return JSON.parse(stdout)[0].results;
  };
} else {
  throw new Error('Usage: export-source.mjs --local <database> | --live');
}

const content = {source: mode.slice(2), exportedAt: new Date().toISOString()};
for (const table of TABLES) content[table] = query(`SELECT * FROM ${table} ORDER BY id`);
content.pendingDrafts = Object.fromEntries(DRAFTABLE.map((table) => [table, query(pending(table)).map((row) => row.slug)]));

await rm(out, {recursive: true, force: true});
await mkdir(resolve(out, 'media'), {recursive: true});
for (const {filename} of content.media) {
  if (!filename || filename.includes('/')) throw new Error('Unexpected media filename: ' + filename);
  const target = resolve(out, 'media', filename);
  if (mode === '--local') await copyFile(resolve(root, '.data/media', filename), target);
  else {
    const r = await fetch(`${site}/api/media/file/${encodeURIComponent(filename)}`);
    if (!r.ok) throw new Error(`${filename}: ${r.status}`);
    await writeFile(target, Buffer.from(await r.arrayBuffer()));
  }
}
await writeFile(resolve(out, 'content.json'), JSON.stringify(content));
console.log(Object.fromEntries(TABLES.map((table) => [table, content[table].length])));
console.log('published entries with unpublished changes:', content.pendingDrafts);
