// Copies the current site's enquiries into .data/enquiries-export.json (git-ignored: it holds personal data).
//   node scripts/export-enquiries.mjs --local ../.data/roofseal.db
//   node scripts/export-enquiries.mjs --live       (read-only SELECTs)
// Prints counts only.
import {execFileSync} from 'node:child_process';
import {mkdir, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {summarise} from './lib/enquiry-sql.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const [mode, path] = process.argv.slice(2);
let query;
if (mode === '--local' && path) {
  const db = new DatabaseSync(resolve(path), {readOnly: true});
  query = (sql) => db.prepare(sql).all();
} else if (mode === '--live') {
  query = (sql) => {
    if (!/^SELECT /.test(sql)) throw new Error('Read-only export: ' + sql);
    const stdout = execFileSync('node_modules/.bin/wrangler', ['d1', 'execute', 'roofseal-preview-cms', '--remote', '--json', '--command', sql], {cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
    return JSON.parse(stdout)[0].results;
  };
} else {
  throw new Error('Usage: export-enquiries.mjs --local <database> | --live');
}

const enquiries = query('SELECT * FROM enquiries ORDER BY id');
const products = query('SELECT * FROM enquiries_products ORDER BY _parent_id, _order');
const out = resolve(process.env.ENQUIRY_EXPORT_FILE ?? resolve(root, '.data/enquiries-export.json'));
await mkdir(dirname(out), {recursive: true});
await writeFile(out, JSON.stringify({exportedAt: new Date().toISOString(), enquiries, products}));
console.log(JSON.stringify(summarise({enquiries})));
