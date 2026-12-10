// Copies .data/enquiries-export.json (see export-enquiries.mjs) into the site's rf_enquiries table.
//   node scripts/import-enquiries.mjs --local [--dry-run] [--file <export.json>]
//   ALLOW_REMOTE=yes node scripts/import-enquiries.mjs --remote [--dry-run]
// Safe to repeat: an enquiry already there (same reference) is left as it is. Prints counts only.
import {execFileSync} from 'node:child_process';
import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {enquiryImportSql, sqlLiteral, summarise} from './lib/enquiry-sql.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const site = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const target = args.includes('--remote') ? 'remote' : args.includes('--local') ? 'local' : '';
if (!target) throw new Error('Usage: import-enquiries.mjs --local|--remote [--dry-run] [--file <export.json>]');
if (target === 'remote' && process.env.ALLOW_REMOTE !== 'yes') throw new Error('A remote import needs ALLOW_REMOTE=yes.');
const file = args.includes('--file') ? resolve(args[args.indexOf('--file') + 1]) : resolve(root, '.data/enquiries-export.json');

const data = JSON.parse(await readFile(file, 'utf8'));
const sqlFile = resolve(root, '.data/enquiries-import.sql');
await writeFile(sqlFile, enquiryImportSql(data));
if (!args.includes('--dry-run')) execFileSync('node_modules/.bin/wrangler', ['d1', 'execute', 'DB', `--${target}`, '--file', sqlFile], {cwd: site, stdio: ['ignore', 'ignore', 'inherit']});
const summary = summarise(data);
if (args.includes('--dry-run')) {
  console.log(JSON.stringify(summary));
} else {
  // INSERT OR IGNORE keeps the first copy and also hides a row the table refused, so ask the database what it holds.
  const present = new Set();
  const references = data.enquiries.map((row) => row.reference);
  for (let start = 0; start < references.length; start += 40) {
    const list = references.slice(start, start + 40).map(sqlLiteral).join(', ');
    const out = execFileSync('node_modules/.bin/wrangler', ['d1', 'execute', 'DB', `--${target}`, '--json', '--command', `SELECT reference FROM rf_enquiries WHERE reference IN (${list})`], {cwd: site, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'inherit']});
    for (const found of JSON.parse(out).at(-1).results) present.add(found.reference);
  }
  const missing = references.filter((reference) => !present.has(reference));
  console.log(JSON.stringify({...summary, stored: present.size, missing: missing.length}));
  if (missing.length) {
    console.error(`${missing.length} of ${references.length} enquiries were not stored.`);
    process.exit(1);
  }
}
