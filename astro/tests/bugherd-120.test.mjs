import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {html} from './helpers.mjs';

test('#120 only the Contact Us form is marked to stay in view', async () => {
  assert.match(await html('/contact-us'), /class="[^"]*formSticky[^"]*"/);
  assert.doesNotMatch(await html('/quote-list'), /class="[^"]*formSticky[^"]*"/);
});

test('#120 it stays below the header on tall desktop screens only', async () => {
  const css = await readFile(new URL('../src/components/enquiry/enquiry.module.css', import.meta.url), 'utf8');
  assert.match(css, /@media \(min-width: 901px\) and \(min-height: 800px\) \{\s*\.formSticky \{ position: sticky; top: 110px; \}/);
});
