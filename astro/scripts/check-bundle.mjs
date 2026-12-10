// Fails when the Worker upload is over the Cloudflare limit (10 MiB gzip on Workers Paid).
//   npm run build && node scripts/check-bundle.mjs [--limit-kib 10240]
// Above 3 MiB gzip the free plan cannot take it: prints a note.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const FREE_PLAN_KIB = 3072;

/** The gzip size, in KiB, from the "Total Upload: … / gzip: … KiB" line wrangler prints. */
export function parseGzipKiB(output) {
  const match = output.match(/gzip:\s*([\d.]+)\s*KiB/);
  if (!match) throw new Error('No "gzip: … KiB" line in the wrangler output.');
  return Number(match[1]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const limit = args.includes('--limit-kib') ? Number(args[args.indexOf('--limit-kib') + 1]) : 10240;
  const source = args.includes('--from-output') ? args[args.indexOf('--from-output') + 1] : null;
  const output = source
    ? readFileSync(source, 'utf8')
    : execFileSync('node_modules/.bin/wrangler', ['deploy', '--dry-run', '--config', 'dist/server/wrangler.json', '--outdir', '.wrangler/bundle-check'], {cwd: fileURLToPath(new URL('..', import.meta.url)), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
  const size = parseGzipKiB(output);
  console.log(`Worker upload: ${size} KiB gzip (limit ${limit} KiB).`);
  if (size > limit) {
    console.error(`Over the limit by ${(size - limit).toFixed(2)} KiB.`);
    process.exit(1);
  }
  if (size > FREE_PLAN_KIB) console.log(`Over ${FREE_PLAN_KIB} KiB: this needs the Workers Paid plan.`);
}
