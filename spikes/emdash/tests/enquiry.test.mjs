import assert from 'node:assert/strict';
import {test} from 'node:test';
import {randomUUID} from 'node:crypto';
const base = process.env.SPIKE_BASE ?? 'http://localhost:4321';
const send = (headers = {}, ip = randomUUID()) => fetch(base + '/api/submit-enquiry', {
  method: 'POST',
  headers: {'content-type': 'application/json', origin: base, 'x-spike-ip': ip, ...headers},
  body: JSON.stringify({reference: randomUUID(), name: 'Spike Test'}),
});

test('same origin saves', async () => assert.equal((await send()).status, 201));
test('foreign origin is refused', async () => assert.equal((await send({origin: 'https://example.com'})).status, 403));
test('non-JSON is refused', async () => assert.equal((await send({'content-type': 'text/plain'})).status, 415));
test('sixth submission from one address is limited', async () => {
  const ip = randomUUID();
  const codes = [];
  for (let i = 0; i < 6; i++) codes.push((await send({}, ip)).status);
  assert.deepEqual(codes, [201, 201, 201, 201, 201, 429]);
});
