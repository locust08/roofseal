// Writes a small WebP copy of each heavy bundled picture, and the list the pages use to pick it.
// /_image cannot resize bundled files on the live Worker (DEPLOY.md), so this is done ahead of time.
// Usage: node scripts/optimize-images.mjs   (run again after adding a large picture)
import {mkdirSync, readdirSync, statSync, writeFileSync} from 'node:fs';
import {join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../../public/', import.meta.url));
const out = 'sites/roofseal/optimized';
const HEAVY = 200_000;
const WIDTH = 1600;
mkdirSync(join(root, out), {recursive: true});

const map = {};
for (const entry of readdirSync(join(root, 'sites/roofseal'), {recursive: true})) {
  const file = join(root, 'sites/roofseal', entry);
  if (!/\.(png|jpe?g)$/i.test(file) || statSync(file).size < HEAVY) continue;
  const name = relative(join(root, 'sites/roofseal'), file).replace(/\//g, '-').replace(/\.\w+$/, '.webp');
  await sharp(file).rotate().resize({width: WIDTH, withoutEnlargement: true}).webp({quality: 80}).toFile(join(root, out, name));
  map['/' + relative(root, file)] = `/${out}/${name}`;
}
writeFileSync(new URL('../src/content/optimized-images.json', import.meta.url), JSON.stringify(map, null, 2) + '\n');
console.log(`${Object.keys(map).length} pictures optimised`);
