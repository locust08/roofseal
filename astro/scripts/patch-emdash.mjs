// Fixes data loss in EmDash 1.7.1: unpublishing copied the published revision's snapshot of the
// entry's links into the new draft, so publishing again removed every link made since, for example
// products added to a category. The live links stay in place, so the draft needs no copy of them.
// Runs after `npm install`; it fails loudly if a new EmDash no longer matches, so the fix is rechecked.
import {readdirSync, readFileSync, writeFileSync} from 'node:fs';

const dist = new URL('../node_modules/emdash/dist/', import.meta.url);
const before = /(const draft = await revisionRepo\.create\(\{\s*collection: type,\s*entryId: id,\s*data: )liveRevision\.data(\s*\}\);\s*draftRevisionId = draft\.id;)/;
const after = '(({ _references, _referencesBaseline, ...data }) => data)(liveRevision.data)';

const files = readdirSync(dist).filter((name) => name.endsWith('.mjs'));
const matching = (test) => files.filter((name) => test(readFileSync(new URL(name, dist), 'utf8')));

if (!matching((code) => code.includes(after)).length) {
  const targets = matching((code) => before.test(code));
  if (targets.length !== 1) throw new Error(`patch-emdash: expected one place to fix, found ${targets.length}. Check whether this EmDash version still needs the fix.`);
  const file = new URL(targets[0], dist);
  writeFileSync(file, readFileSync(file, 'utf8').replace(before, `$1${after}$2`));
  console.log(`patch-emdash: fixed ${targets[0]}`);
}
