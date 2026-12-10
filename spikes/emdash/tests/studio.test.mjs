import assert from 'node:assert/strict';
import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
const base = process.env.SPIKE_BASE ?? 'http://localhost:4321';

test('anonymous visitor gets no enquiry data', async () => {
  const r = await fetch(base + '/studio/enquiries', {redirect: 'manual'});
  assert.equal(r.status, 403);
  assert.doesNotMatch(await r.text(), /Spike Test/);
});

// Dev-only sign-in (exists only under `astro dev`). EmDash levels: Editor 40, Admin 50.
async function signIn(path) {
  const r = await fetch(base + path, {redirect: 'manual'});
  const jar = r.headers.getSetCookie().map((c) => c.split(';')[0]);
  assert.ok(jar.length, 'dev sign-in returned no session cookie: ' + r.status);
  return jar.join('; ');
}
const open = async (cookie) => fetch(base + '/studio/enquiries', {headers: {cookie}, redirect: 'manual'});

// The dev sign-in has no role option, so lower the local dev user to Editor for this test.
const setRole = (role) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local',
  '--command', `UPDATE users SET role = ${role} WHERE email = 'dev@emdash.local'`],
  {cwd: new URL('..', import.meta.url), stdio: 'ignore'});

test('editor is refused', async () => {
  const cookie = await signIn('/_emdash/api/setup/dev-bypass?redirect=/x');
  setRole(40);
  try {
    const r = await open(cookie);
    assert.equal(r.status, 403);
    assert.doesNotMatch(await r.text(), /Spike Test/);
  } finally {
    setRole(50);
  }
});

test('admin sees the enquiries, uncached', async () => {
  const r = await open(await signIn('/_emdash/api/setup/dev-bypass?redirect=/x'));
  assert.equal(r.status, 200);
  assert.match(r.headers.get('cache-control'), /no-store/);
  assert.match(await r.text(), /Spike Test/);
});
