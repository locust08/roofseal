import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

// Components run in the browser. One runtime import of a module that reads the CMS breaks the production build.
const src = fileURLToPath(new URL('../src', import.meta.url));
const serverOnly = (path) => /from "(emdash|astro:[a-z]+|cloudflare:[a-z]+|node:[a-z/]+)"/.test(readFileSync(path, 'utf8'));

test('no component imports a server-only module at runtime', () => {
  const wrong = [];
  for (const name of readdirSync(join(src, 'components'), {recursive: true}).filter((n) => /\.tsx?$/.test(n))) {
    const file = join(src, 'components', name);
    for (const [, specifier] of readFileSync(file, 'utf8').matchAll(/^import (?!type )[^;]*?from "(\.[^"]+)";/gm)) {
      const target = ['', '.ts', '.tsx'].map((ext) => resolve(dirname(file), specifier + ext)).find((path) => existsSync(path) && /\.tsx?$/.test(path));
      if (target && serverOnly(target)) wrong.push(`${name} imports ${specifier}`);
    }
  }
  assert.deepEqual(wrong, []);
});
