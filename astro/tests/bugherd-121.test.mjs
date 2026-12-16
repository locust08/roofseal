import assert from 'node:assert/strict';
import {test} from 'node:test';
import {html} from './helpers.mjs';

// Visible markup only: the island props also carry the settings.
const visible = async (path) => (await html(path)).replace(/<astro-island[^>]*>/g, '');

test('#121 weekday hours are 8:30 AM - 5:30 PM on Contact Us and in the footer', async () => {
  const page = await visible('/contact-us');
  const main = page.match(/<main[\s\S]*<\/main>/)[0];
  const footer = page.match(/<footer[\s\S]*<\/footer>/)[0];
  for (const part of [main, footer]) {
    assert.match(part, /8:30 AM [-–] 5:30 PM/);
    assert.doesNotMatch(part, /8\.30AM [-–] 5PM/);
  }
});
