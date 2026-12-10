import {readFileSync} from 'node:fs';

// Entries taken off the live site after the export in .data/migration-source/ was made.
// The migration and the tests treat them as drafts, so a fresh database matches the live site.
const retired = {resources: ['catalogue-glasswool-blanket']}; // BugHerd #96: duplicate catalogue

export function readSource() {
  const content = JSON.parse(readFileSync(new URL('../../../.data/migration-source/content.json', import.meta.url), 'utf8'));
  for (const [collection, slugs] of Object.entries(retired)) {
    for (const row of content[collection]) if (slugs.includes(row.slug)) row._status = 'draft';
  }
  return content;
}
