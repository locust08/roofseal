import assert from 'node:assert/strict';
import {test} from 'node:test';
import {crawl} from '../scripts/check-links.mjs';

test('the crawl follows internal links once and names each broken one', async () => {
  const pages = {'/': '<a href="/a#x">a</a><a class="c" href="/gone">g</a><a href="https://elsewhere.test/">o</a>', '/a': '<a href="/">home</a><a href="/a">self</a>'};
  const asked = [];
  const fetchImpl = async (url) => {
    const path = new URL(url).pathname;
    asked.push(path);
    return new Response(pages[path] ?? '', {status: path in pages ? 200 : 404, headers: {'content-type': 'text/html'}});
  };
  const result = await crawl('https://site.test', fetchImpl);
  assert.deepEqual(asked.sort(), ['/', '/a', '/gone']);
  assert.deepEqual(result.broken, ['404 https://site.test/gone (linked from https://site.test/)']);
});
