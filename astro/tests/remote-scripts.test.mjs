import assert from 'node:assert/strict';
import {test} from 'node:test';
import {connect} from '../scripts/lib/api.mjs';

const TOKEN = 'ec_pat_SECRETSECRETSECRET';
const never = async () => { throw new Error('network used'); };

test('a remote site is refused without a token', async () => {
  await assert.rejects(connect('https://example.test', {token: '', allowRemote: 'yes', fetchImpl: never}), /token/i);
});

test('a remote site is refused without the explicit flag, and the token is not printed', async () => {
  await assert.rejects(connect('https://example.test', {token: TOKEN, allowRemote: '', fetchImpl: never}), (error) => {
    assert.match(error.message, /ALLOW_REMOTE/);
    assert.ok(!error.message.includes(TOKEN));
    return true;
  });
});

test('with token and flag a remote call sends the token and the origin and signs in nowhere', async () => {
  const seen = [];
  const fetchImpl = async (url, init) => { seen.push({url: String(url), init}); return new Response(JSON.stringify({data: {ok: true}}), {status: 200}); };
  const {call} = await connect('https://example.test', {token: TOKEN, allowRemote: 'yes', fetchImpl});
  assert.equal(seen.length, 0, 'nothing is sent before the first call');
  assert.deepEqual(await call('GET', '/settings'), {ok: true});
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, 'https://example.test/_emdash/api/settings');
  assert.equal(seen[0].init.headers.Authorization, `Bearer ${TOKEN}`);
  assert.equal(seen[0].init.headers.origin, 'https://example.test');
  assert.ok(!('cookie' in seen[0].init.headers));
});

test('a failed remote call does not repeat the token in its error', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({error: 'no'}), {status: 401});
  const {call} = await connect('https://example.test', {token: TOKEN, allowRemote: 'yes', fetchImpl});
  await assert.rejects(call('GET', '/settings'), (error) => { assert.ok(!error.message.includes(TOKEN)); return true; });
});

test('a local site still signs in with the development route and needs no token', async () => {
  const calls = [];
  const fetchImpl = async (url) => { calls.push(String(url)); return new Response(null, {status: 302, headers: {'set-cookie': 'a=b; Path=/'}}); };
  await connect('http://localhost:4322', {fetchImpl});
  assert.match(calls[0], /\/_emdash\/api\/auth\/dev-bypass/);
});
