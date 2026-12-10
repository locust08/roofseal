import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {html} from './helpers.mjs';

const source = (path) => readFile(new URL(`../src/${path}`, import.meta.url), 'utf8');

test('#113 #114 the two highlighted headings are upright', async () => {
  const css = await source('components/home/home.module.css');
  assert.match(css, /\.heroCopy h1 em,\s*\.projects h2 em\s*\{[^}]*font-style: normal/);
});

test('#116 the contact list stays in the page so that it can animate', async () => {
  const page = await html('/about');
  assert.match(page, /id="whatsapp-contacts" aria-label="WhatsApp contacts" data-open="false"/);
  const css = await source('styles/roofseal.css');
  assert.match(css, /\.floating-contacts ul\[data-open="true"\]\s*\{[^}]*visibility: visible/);
});

test('#117 #118 testimonials sit on white', async () => {
  assert.match(await source('components/shared/testimonials.module.css'), /\.testimonials \{[^}]*background: #fff;/);
});

test('#118 the slanted edge above the footer is back on About', async () => {
  const page = await html('/about');
  const after = page.slice(page.indexOf('aria-roledescription="carousel"'));
  assert.ok(after.slice(0, after.indexOf('</main>')).includes('f6ee5facfaa5cb54-db8fc.svg'));
});
