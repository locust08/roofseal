// Import and export for the redirect manager, and export of the addresses that answered 404.
//   node scripts/redirects.mjs export out.csv
//   node scripts/redirects.mjs export-404 out.csv
//   node scripts/redirects.mjs import in.csv [--dry-run]     columns: source,destination[,type]
// Local by default. Remote sites need BASE, EMDASH_TOKEN and ALLOW_REMOTE=yes (see scripts/lib/api.mjs).
// Import only adds rules: a source that already has one is left as it is.
import {readFile, writeFile} from 'node:fs/promises';
import {connect} from './lib/api.mjs';
import {parseCsv, plan, toCsv} from './lib/redirects-csv.mjs';

const [command, file, flag] = process.argv.slice(2);
if (!['export', 'export-404', 'import'].includes(command) || !file) {
  console.error('Usage: node scripts/redirects.mjs export|export-404|import <file.csv> [--dry-run]');
  process.exit(1);
}
const {call, list} = await connect();

if (command === 'import') {
  const rules = plan(parseCsv(await readFile(file, 'utf8')), new Set((await list('/redirects')).map((rule) => rule.source)));
  for (const rule of rules) {
    console.log(`${flag === '--dry-run' ? 'would add' : 'add'} ${rule.type} ${rule.source} ${rule.destination}`);
    if (flag !== '--dry-run') await call('POST', '/redirects', {json: {...rule, destination: rule.destination || undefined, groupName: 'import'}});
  }
  console.log(`${rules.length} rules${flag === '--dry-run' ? ' to add' : ' added'}`);
} else {
  const rows = await list(command === 'export' ? '/redirects' : '/redirects/404s');
  const columns = command === 'export' ? ['source', 'destination', 'type', 'enabled'] : [...new Set(rows.flatMap((row) => Object.keys(row)))].filter((key) => key !== 'ip');
  await writeFile(file, toCsv(rows, columns));
  console.log(`${rows.length} rows written to ${file}`);
}
