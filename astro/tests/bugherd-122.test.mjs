import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {base, html} from './helpers.mjs';

test('#122 the team section shows the supplied group photo (1080x834)', async () => {
  const src = (await html('/about')).match(/<img[^>]*class="[^"]*teamPhoto[^"]*"[^>]*src="([^"]+)"/)?.[1]
    ?? (await html('/about')).match(/<img[^>]*src="([^"]+)"[^>]*class="[^"]*teamPhoto[^"]*"/)?.[1];
  assert.ok(src, 'team photo found');
  const bytes = Buffer.from(await (await fetch(new URL(src, base))).arrayBuffer());
  const {default: sharp} = await import('sharp');
  const {width, height} = await sharp(bytes).metadata();
  assert.deepEqual([width, height], [1080, 834]);
});

test('#122 the photo fills the section from its bottom edge on desktop', async () => {
  const css = await readFile(new URL('../src/components/about/about.module.css', import.meta.url), 'utf8');
  assert.match(css, /\/\* #122[^*]*\*\/\s*\.teamPhoto \{ inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center bottom; \}/);
});
