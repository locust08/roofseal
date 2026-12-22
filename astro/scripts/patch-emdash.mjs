// Fixes two kinds of data loss in EmDash 1.7.1. A published revision records every link of an entry,
// including links owned by the other end (the products and subcategories of a category).
// 1. Unpublish copied that record into the new draft, so publishing again removed every link made since.
// 2. Restoring a category revision did the same to its products and subcategories.
// Runs after `npm install`; it fails loudly if a new EmDash no longer matches, so the fixes are rechecked.
import {readdirSync, readFileSync, writeFileSync} from 'node:fs';

const dist = new URL('../node_modules/emdash/dist/', import.meta.url);

const patches = [
  {
    name: 'unpublish keeps the live links',
    // The live links stay in place on unpublish, so the draft needs no copy of them.
    before: /(const draft = await revisionRepo\.create\(\{\s*collection: type,\s*entryId: id,\s*data: )liveRevision\.data(\s*\}\);\s*draftRevisionId = draft\.id;)/g,
    added: '(({ _references, _referencesBaseline, ...data }) => data)(liveRevision.data)',
    replacement: (added) => `$1${added}$2`,
  },
  {
    name: 'restoring a category keeps its products and subcategories',
    before: /const newDraftId = await contentRepo\.restoreDraftRevision\(/g,
    added: 'if (revision.collection === "categories" && restoredData._references) { const { products, children, ...own } = restoredData._references; restoredData._references = own; }',
    replacement: (added) => `${added}\n\t\t\t$&`,
  },
  {
    name: 'an editor redirect keeps the query string',
    in: 'astro/middleware/',
    before: /return context\.redirect\(encodeLocation\(destination\), code\);/g,
    added: 'const target = encodeLocation(destination); return context.redirect(/[?#]/.test(target) ? target : target + context.url.search, code);',
    replacement: (added) => added,
  },
];

const list = (folder) => readdirSync(new URL(folder, dist)).filter((name) => name.endsWith('.mjs')).map((name) => folder + name);
const read = (name) => readFileSync(new URL(name, dist), 'utf8');

for (const {name, before, added, replacement, in: folder = './'} of patches) {
  const files = list(folder);
  if (files.some((file) => read(file).includes(added))) continue;
  const targets = files.flatMap((file) => (read(file).match(before) ?? []).map(() => file));
  if (targets.length !== 1) throw new Error(`patch-emdash: "${name}" expected one place to fix, found ${targets.length}. Check whether this EmDash version still needs the fix.`);
  writeFileSync(new URL(targets[0], dist), read(targets[0]).replace(before, replacement(added)));
  console.log(`patch-emdash: ${name} (${targets[0]})`);
}
