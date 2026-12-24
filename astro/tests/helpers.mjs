import {execFile, execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {promisify} from 'node:util';
export const base = process.env.ASTRO_BASE ?? 'http://localhost:4322';
export const html = async (path, headers) => (await fetch(base + path, {headers})).text();

const script = async (name) => (await promisify(execFile)('node', [`scripts/${name}`], {cwd: new URL('..', import.meta.url), env: {...process.env, BASE: base}})).stdout;
export const seedContent = () => script('seed-content.mjs');
export const migrate = () => script('migrate.mjs');

// Dev-only sign-in (exists only under `astro dev`). First-time setup applies the seed;
// it runs only on an empty database, because applying the seed again resets every menu.
export async function adminCookie() {
  const signIn = (path) => fetch(base + path + '?redirect=/x', {redirect: 'manual'});
  let r = await signIn('/_emdash/api/auth/dev-bypass');
  if (r.status === 409) r = await signIn('/_emdash/api/setup/dev-bypass');
  const jar = r.headers.getSetCookie().map((c) => c.split(';')[0]);
  if (!jar.length) throw new Error('dev sign-in returned no cookie: ' + r.status);
  return jar.join('; ');
}

export async function api(cookie, method, path, body) {
  const r = await fetch(base + '/_emdash/api' + path, {
    method,
    headers: {cookie, origin: base, 'X-EmDash-Request': '1', 'content-type': 'application/json'},
    body: body && JSON.stringify(body),
  });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${JSON.stringify(json).slice(0, 300)}`);
  return json.data;
}

// Every item of a paginated list.
export async function listAll(cookie, path) {
  const items = [];
  for (let cursor; ;) {
    const page = await api(cookie, 'GET', `${path}${path.includes('?') ? '&' : '?'}limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`);
    items.push(...page.items);
    if (!(cursor = page.nextCursor)) return items;
  }
}

export const live = process.env.BASELINE ?? 'https://roofseal.sites.locus-t.com';
// Visible text of <main>, ignoring markup and whitespace. The live catalogue pages have no <main>: for those, from the breadcrumb to the footer.
const region = (body) => body.match(/<main[\s\S]*<\/main>/)?.[0] ?? body.match(/<nav[^>]*aria-label="Breadcrumb"[\s\S]*?(?=<footer)/)?.[0] ?? '';
export const mainText = (body) => region(body)
  .replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, '');

// A page title with the live site's repeated brand ("X | Roofseal | Roofseal") collapsed: the site name
// is added once, and not at all when the title already names it.
export const titleOf = (body) => (body.match(/<title>([^<]*)<\/title>/)?.[1] ?? '').replace(/( \| Roofseal)+$/, ' | Roofseal')
  .replace(/^(.*Roofseal.*) \| Roofseal$/, '$1');

// The picture behind a resized or converted address: /_image of a media file, or a WebP copy of a bundled one.
const copies = Object.fromEntries(Object.entries(JSON.parse(readFileSync(new URL('../src/content/optimized-images.json', import.meta.url), 'utf8'))).map(([from, to]) => [to, from]));
export const originalPicture = (src) => (src.startsWith('/_image?') ? new URL(src, 'http://x').searchParams.get('href') : copies[src] ?? src);

// Change fields of a fixed entry, run the check, put the old values back.
export async function withEntry(cookie, collection, slug, data, check) {
  const before = (await api(cookie, 'GET', `/content/${collection}/${slug}`)).item.data;
  const put = async (values) => {
    await api(cookie, 'PUT', `/content/${collection}/${slug}`, {data: values});
    await api(cookie, 'POST', `/content/${collection}/${slug}/publish`, {});
  };
  await put(data);
  try { await check(); } finally { await put(Object.fromEntries(Object.keys(data).map((key) => [key, before[key] ?? null]))); }
}

// Run SQL against the local D1 database the dev server uses (rows of the last statement).
export function sqlLocal(sql) {
  const out = execFileSync('node_modules/.bin/wrangler', ['d1', 'execute', 'DB', '--local', '--json', '--command', sql], {cwd: new URL('..', import.meta.url), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26});
  return JSON.parse(out).at(-1).results ?? [];
}
