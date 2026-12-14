import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {html} from './helpers.mjs';

test('#120 only the Contact Us form is marked to stay in view', async () => {
  assert.match(await html('/contact-us'), /class="[^"]*formSticky[^"]*"/);
  assert.doesNotMatch(await html('/quote-list'), /class="[^"]*formSticky[^"]*"/);
});

test('#120 it stays below the header on any desktop-width window, and scrolls inside itself when the window is shorter than the form', async () => {
  const css = await readFile(new URL('../src/components/enquiry/enquiry.module.css', import.meta.url), 'utf8');
  assert.match(css, /@media \(min-width: 901px\) \{\s*\.formSticky \{ position: sticky; top: 110px; max-height: calc\(100vh - 130px\); overflow-y: auto; \}/);
});
