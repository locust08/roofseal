// Follows every internal link from the home page and fails when one does not answer 200.
// Usage: BASE=https://roofseal.sites.locus-t.com node scripts/check-links.mjs   (GET requests only)
import {fileURLToPath} from 'node:url';

/** Internal page addresses a document links to, without fragments. */
export function internalLinks(html, pageUrl) {
  const found = new Set();
  for (const [, href] of html.matchAll(/<a\s[^>]*?href="([^"]*)"/g)) {
    const url = new URL(href.replace(/&amp;/g, '&'), pageUrl);
    if (url.origin === new URL(pageUrl).origin && !url.pathname.startsWith('/_emdash/')) found.add(url.origin + url.pathname + url.search);
  }
  return [...found];
}

export async function crawl(base, fetchImpl = fetch) {
  const start = new URL('/', base).href;
  const from = new Map([[start, '']]);
  const broken = [];
  for (const [url, source] of from) {
    const response = await fetchImpl(url);
    if (response.status !== 200) broken.push(`${response.status} ${url} (linked from ${source || 'start'})`);
    else if (response.headers.get('content-type')?.startsWith('text/html'))
      for (const link of internalLinks(await response.text(), url)) if (!from.has(link)) from.set(link, url);
  }
  return {checked: from.size, broken};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const {checked, broken} = await crawl(process.env.BASE ?? 'http://localhost:4322');
  for (const line of broken) console.error(line);
  console.log(`${checked} addresses checked, ${broken.length} broken`);
  if (broken.length) process.exit(1);
}
