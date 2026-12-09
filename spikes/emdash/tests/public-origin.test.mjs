import assert from 'node:assert/strict';
import {test} from 'node:test';
import {publicOrigin} from '../src/lib/public-origin.ts';

test('deployed without a configured public URL accepts no origin', () =>
  assert.equal(publicOrigin(undefined, 'https://x.workers.dev', false), null));
test('configured URL is compared as an origin', () =>
  assert.equal(publicOrigin('https://site.example/', 'https://x.workers.dev', false), 'https://site.example'));
test('local development falls back to the request origin', () =>
  assert.equal(publicOrigin(undefined, 'http://localhost:4321', true), 'http://localhost:4321'));
