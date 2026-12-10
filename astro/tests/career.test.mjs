import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {before, test} from 'node:test';
import {promisify} from 'node:util';
import {adminCookie, api, base, html, live, mainText} from './helpers.mjs';

let cookie;
before(async () => {
  cookie = await adminCookie();
  await promisify(execFile)('node', ['scripts/migrate.mjs'], {cwd: new URL('..', import.meta.url), env: {...process.env, BASE: base}});
}, {timeout: 900_000});

test('careers reads the same as the live page', async () => {
  const [ours, theirs] = await Promise.all([html('/career'), (await fetch(`${live}/career`)).text()]);
  assert.equal(mainText(ours), mainText(theirs));
});

test('positions expand, applications stay closed and the page is not indexed', async () => {
  const page = await html('/career');
  const {items} = await api(cookie, 'GET', '/content/careers?limit=100');
  const examples = items.filter((p) => p.slug.startsWith('placeholder-'));
  assert.equal(examples.length, 3);
  for (const p of examples) assert.ok(page.includes(p.data.title) && page.includes(`id="position-${p.slug}"`), p.slug);
  for (const text of ['Job Description', 'Job Scope', 'Requirements', 'Applications Closed']) assert.ok(page.includes(text), text);
  assert.match(page, /<details[^>]*id="position-placeholder-sales-executive"/);
  assert.match(page, /<fieldset disabled="">/);
  for (const text of ['Draft for client review', 'Placeholder — not a live vacancy', 'website review only', 'layout review only', '(Placeholder)']) assert.ok(!page.includes(text), text);
  for (const p of examples) assert.ok(!p.data.editorial_notes || !page.includes(p.data.editorial_notes), 'editorial notes leaked');
  assert.ok(!page.includes('"@type":"JobPosting"'));
  assert.match(page, /name="robots" content="[^"]*noindex/);
});

test('a draft position is hidden, and writing needs a sign-in', async () => {
  const slug = 'placeholder-sales-executive';
  const {item} = await api(cookie, 'GET', `/content/careers/${slug}`);
  await api(cookie, 'POST', `/content/careers/${slug}/unpublish`, {});
  try {
    const page = await html('/career');
    assert.ok(!page.includes(`position-${slug}`) && !page.includes(item.data.title));
  } finally { await api(cookie, 'POST', `/content/careers/${slug}/publish`, {}); }
  const anonymous = await fetch(`${base}/_emdash/api/content/careers`, {method: 'POST', headers: {'content-type': 'application/json', 'X-EmDash-Request': '1', origin: base}, body: JSON.stringify({slug: 'nobody', data: {title: 'x'}})});
  assert.ok([401, 403].includes(anonymous.status), String(anonymous.status));
});

test('the preview link of a draft position shows it, and only with the link', async () => {
  const {item} = await api(cookie, 'POST', '/content/careers', {slug: `draft-role-${Date.now()}`, data: {title: 'Unannounced role', summary: 'Soon'}});
  try {
    const {url} = await api(cookie, 'POST', `/content/careers/${item.id}/preview-url`, {});
    const response = await fetch(new URL(url, base));
    assert.equal(response.status, 200, url);
    assert.ok((await response.text()).includes('Unannounced role'));
    assert.equal((await fetch(`${base}/careers/${item.id}`)).status, 404);
    assert.ok(!(await html('/career')).includes('Unannounced role'));
  } finally {
    await api(cookie, 'DELETE', `/content/careers/${item.id}`);
    await api(cookie, 'DELETE', `/content/careers/${item.id}/permanent`);
  }
});
