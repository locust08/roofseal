// Publishes the built site to the live Workers for Platforms namespace.
//   npm run deploy [-- --dry-run]
// The ids are added to the built configuration only: a database_id in wrangler.jsonc would give
// local development and the tests an empty local database.
import {spawnSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const ACCOUNT_ID = 'e7c515dde995479daacd82ad79dfc3e8';
const DATABASE_ID = 'df4d0639-ef7b-4721-92b5-b586a89fab05';
const SESSION_ID = '624dd31244214c89a081b46bbe82c636';
const NAMESPACE = 'landing-page-production';
const CONFIG = 'dist/server/wrangler.json';
// Every variable is passed on each deploy; secrets already on the script are kept.
const VARS = ['EMDASH_SITE_URL:https://roofseal.sites.locus-t.com', 'ENQUIRY_IP_HEADER:CF-Connecting-IP'];

/** The built wrangler configuration with the live account and resource ids filled in. */
export function productionConfig(built) {
  if (built.name !== 'roofseal-astro' || !built.d1_databases?.some((d) => d.binding === 'DB')) {
    throw new Error(`${CONFIG} is not the roofseal-astro build.`);
  }
  return {
    ...built,
    account_id: ACCOUNT_ID,
    d1_databases: built.d1_databases.map((d) => (d.binding === 'DB' ? {...d, database_id: DATABASE_ID} : d)),
    kv_namespaces: [...(built.kv_namespaces ?? []).filter((k) => k.binding !== 'SESSION'), {binding: 'SESSION', id: SESSION_ID}],
  };
}

/** Arguments for wrangler; `extra` is passed through (for example --dry-run). */
export function deployArgs(extra) {
  return ['deploy', '--config', CONFIG, '--dispatch-namespace', NAMESPACE, ...VARS.flatMap((v) => ['--var', v]), ...extra];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const path = `${root}${CONFIG}`;
  writeFileSync(path, JSON.stringify(productionConfig(JSON.parse(readFileSync(path, 'utf8')))));
  const run = spawnSync(`${root}node_modules/.bin/wrangler`, deployArgs(process.argv.slice(2)), {cwd: root, stdio: 'inherit', env: {...process.env, CLOUDFLARE_ACCOUNT_ID: ACCOUNT_ID}});
  process.exit(run.status ?? 1);
}
