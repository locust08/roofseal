import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const built = () => ({name: 'roofseal-astro', main: 'entry.mjs', d1_databases: [{binding: 'DB', database_name: 'roofseal-astro'}], r2_buckets: [{binding: 'MEDIA', bucket_name: 'roofseal-astro-media'}], kv_namespaces: [{binding: 'SESSION'}]});

test('npm run deploy goes through the namespace deploy script', () => {
  const {scripts} = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
  assert.match(scripts.deploy, /node scripts\/deploy\.mjs$/);
  assert.doesNotMatch(scripts.deploy, /wrangler deploy/);
});

test('the deploy command targets the live namespace and passes every variable', async () => {
  const {deployArgs} = await import('../scripts/deploy.mjs');
  assert.deepEqual(deployArgs([]), ['deploy', '--config', 'dist/server/wrangler.json', '--dispatch-namespace', 'landing-page-production', '--var', 'EMDASH_SITE_URL:https://roofseal.sites.locus-t.com', '--var', 'ENQUIRY_IP_HEADER:CF-Connecting-IP']);
  assert.equal(deployArgs(['--dry-run']).at(-1), '--dry-run');
});

test('the built configuration gets the live account and resource ids, so nothing new is provisioned', async () => {
  const {productionConfig} = await import('../scripts/deploy.mjs');
  const config = productionConfig(built());
  assert.equal(config.account_id, 'e7c515dde995479daacd82ad79dfc3e8');
  assert.deepEqual(config.d1_databases, [{binding: 'DB', database_name: 'roofseal-astro', database_id: 'df4d0639-ef7b-4721-92b5-b586a89fab05'}]);
  assert.deepEqual(config.kv_namespaces, [{binding: 'SESSION', id: '624dd31244214c89a081b46bbe82c636'}]);
  assert.deepEqual(config.r2_buckets, built().r2_buckets);
});

test('a build that is not this site is refused', async () => {
  const {productionConfig} = await import('../scripts/deploy.mjs');
  assert.throws(() => productionConfig({...built(), name: 'roofseal'}), /not the roofseal-astro build/);
  assert.throws(() => productionConfig({...built(), d1_databases: []}), /not the roofseal-astro build/);
});
