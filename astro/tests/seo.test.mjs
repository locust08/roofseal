import assert from 'node:assert/strict';
import {before, test} from 'node:test';
import {adminCookie, api, base, html, migrate, withEntry} from './helpers.mjs';

let cookie;
before(async () => { cookie = await adminCookie(); await migrate(); }, {timeout: 900_000});

const attr = (body, pattern) => body.match(pattern)?.[1];
const canonical = (body) => attr(body, /<link rel="canonical" href="([^"]*)"/);
const meta = (body, name) => attr(body, new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`));
const ld = (body) => [...body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const types = (body) => ld(body).map((item) => item['@type']);

const PAGES = ['/', '/about', '/why-roofseal', '/metal-roofing-division', '/doors-frames-division', '/roof-covering', '/metal-roof-system',
  '/materials-from-bluescope-malaysia', '/catalogues', '/resources', '/blogs', '/blogs/articles', '/portfolio/metal-roof', '/portfolio/metal-doors-frames',
  '/contact-us', '/categories/structural', '/products/roofseal-deck762'];

test('every page has an absolute self-canonical, social tags, one brand in the title and its own description', async () => {
  const descriptions = new Map();
  const wrong = [];
  for (const path of PAGES) {
    const body = await html(path);
    const url = canonical(body);
    if (url !== base + path) wrong.push(`${path}: canonical ${url}`);
    if (meta(body, 'og:url') !== url) wrong.push(`${path}: og:url`);
    for (const name of ['og:title', 'og:description', 'og:image', 'twitter:card']) if (!meta(body, name)) wrong.push(`${path}: no ${name}`);
    if (!/^https?:\/\//.test(meta(body, 'og:image') ?? '')) wrong.push(`${path}: og:image is not absolute`);
    const title = attr(body, /<title>([^<]*)<\/title>/);
    if (title.split('Roofseal').length > 2 && path !== '/why-roofseal') wrong.push(`${path}: title ${title}`);
    const description = meta(body, 'description');
    if (descriptions.has(description)) wrong.push(`${path}: description as on ${descriptions.get(description)}`);
    descriptions.set(description, path);
  }
  assert.deepEqual(wrong, []);
}, {timeout: 300_000});

test('a query keeps the canonical clean, and slash variants move to it with their query', async () => {
  assert.equal(canonical(await html('/about?utm_source=x')), `${base}/about`);
  for (const [from, to] of [['/about/?utm_source=x', '/about?utm_source=x'], ['//about', '/about']]) {
    const response = await fetch(base + from, {redirect: 'manual'});
    assert.equal(response.status, 301, from);
    const location = new URL(response.headers.get('location'), base);
    assert.equal(location.pathname + location.search, to, from);
  }
});

test('structured data describes the organisation, the site, the breadcrumbs and the page', async () => {
  assert.deepEqual(types(await html('/')).sort(), ['Organization', 'WebSite']);
  const product = await html('/products/roofseal-deck762');
  for (const type of ['Organization', 'BreadcrumbList', 'Product']) assert.ok(types(product).includes(type), type);
  assert.equal(ld(product).find((item) => item['@type'] === 'Product').offers, undefined);
  const contact = ld(await html('/contact-us')).filter((item) => item['@type'] === 'LocalBusiness');
  assert.equal(contact.length, 2);
  assert.ok(contact.every((item) => item.address && item.parentOrganization));
  const post = await html('/blogs/the-ultimate-guide-to-choosing-the-right-roofing-material-for-your-home-or-business');
  assert.ok(types(post).includes('BlogPosting'));
  assert.ok(post.indexOf('<h1') < post.indexOf('<h2'), 'no h2 before the h1');
});

test('the sitemap lists published, indexable pages at their real addresses', async () => {
  const response = await fetch(`${base}/sitemap.xml`);
  assert.match(response.headers.get('content-type'), /xml/);
  const paths = [...(await response.text()).matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  assert.equal(new Set(paths).size, paths.length);
  for (const path of ['/', '/about', '/categories/structural', '/products/roofseal-deck762', '/roof-covering', '/metal-roof-system',
    '/blogs/the-ultimate-guide-to-choosing-the-right-roofing-material-for-your-home-or-business']) assert.ok(paths.includes(path), path);
  for (const path of ['/career', '/privacy-policy', '/terms-and-conditions', '/quote-list', '/blogs/news', '/blogs/events', '/categories/roof-covering']) assert.ok(!paths.includes(path), path);
  const wrong = [];
  for (const path of paths) {
    const page = await fetch(base + path, {redirect: 'manual'});
    if (page.status !== 200) wrong.push(`${path}: ${page.status}`);
    else await page.body.cancel();
  }
  assert.deepEqual(wrong, []);
}, {timeout: 600_000});

test('empty listings and previews are kept out of search and out of the menu', async () => {
  const noindex = /<meta name="robots" content="noindex, nofollow"/;
  for (const path of ['/blogs/news', '/blogs/events', '/quote-list', '/about?_preview=x']) assert.match(await html(path), noindex, path);
  assert.doesNotMatch(await html('/blogs/articles'), noindex);
  const home = await html('/');
  assert.ok(!home.includes('href="/blogs/news"') && !home.includes('href="/blogs/events"'));
});

test('the SEO panel of an entry overrides title, description, canonical and indexing', async () => {
  const seo = {title: 'Panel title', description: 'Panel description.', canonical: `${base}/elsewhere`, noIndex: true};
  const path = '/content/products/roofseal-deck762';
  const before = (await api(cookie, 'GET', path)).item;
  await api(cookie, 'PUT', path, {seo});
  try {
    const body = await html('/products/roofseal-deck762');
    assert.match(body, /<title>Panel title \| Roofseal<\/title>/);
    assert.equal(meta(body, 'description'), 'Panel description.');
    assert.equal(canonical(body), `${base}/elsewhere`);
    assert.equal(meta(body, 'robots'), 'noindex, nofollow');
    assert.ok(!(await html('/sitemap.xml')).includes('/products/roofseal-deck762<'));
  } finally {
    await api(cookie, 'PUT', path, {seo: {title: before.seo?.title ?? null, description: before.seo?.description ?? null, canonical: before.seo?.canonical ?? null, noIndex: false}});
  }
});

test('a malformed slug is refused', async () => {
  await assert.rejects(api(cookie, 'POST', '/content/products', {slug: `Bad Slug ${Date.now()}`, data: {title: 'Bad'}}), /lowercase/);
});

test('a renamed blog post still answers at its old address, and unknown posts stay 404', async () => {
  const slug = `seo-move-${Date.now()}`;
  const {item} = await api(cookie, 'POST', '/content/resources', {slug, data: {title: 'Move me', type: 'article', post_category: 'article'}});
  await api(cookie, 'POST', `/content/resources/${item.id}/publish`, {});
  try {
    await api(cookie, 'PUT', `/content/resources/${item.id}`, {slug: `${slug}-new`});
    await api(cookie, 'POST', `/content/resources/${item.id}/publish`, {});
    const moved = await fetch(`${base}/blogs/${slug}`, {redirect: 'manual'});
    assert.equal(moved.status, 301);
    assert.equal(new URL(moved.headers.get('location'), base).pathname, `/blogs/${slug}-new`);
    assert.equal((await fetch(`${base}/blogs/never-existed`, {redirect: 'manual'})).status, 404);
  } finally {
    await api(cookie, 'DELETE', `/content/resources/${item.id}`);
  }
});

test('an editor redirect keeps the query string', async () => {
  const source = `/seo-old-${Date.now()}`;
  const made = await api(cookie, 'POST', '/redirects', {source, destination: '/about', type: 301});
  try {
    const response = await fetch(`${base}${source}?utm_source=x`, {redirect: 'manual'});
    assert.equal(new URL(response.headers.get('location'), base).search, '?utm_source=x');
  } finally {
    await api(cookie, 'DELETE', `/redirects/${made.id}`);
  }
});

test('pictures below the fold wait, the hero goes first, and media is resized and cached', async () => {
  const about = await html('/about');
  const media = [...about.matchAll(/<img[^>]*src="(\/(?:_emdash|_image)[^"]*)"[^>]*>/g)];
  assert.ok(media.length > 5);
  assert.ok(media.every(([tag]) => /srcSet=|srcset=/.test(tag) && /src="\/_image/.test(tag)), 'CMS pictures go through /_image with a srcset');
  assert.ok(media.filter(([tag]) => tag.includes('loading="lazy"')).length > 5);
  assert.match(await html('/'), /fetchPriority="high"|fetchpriority="high"/);
  const file = await fetch(base + (await html('/products/roofseal-deck762')).match(/\/_emdash\/api\/media\/file\/[A-Z0-9]+\.[a-z]+/)[0]);
  assert.match(file.headers.get('cache-control'), /max-age=31536000/);
});

test('the 404 page keeps the navigation, and every page can skip to its content', async () => {
  const missing = await (await fetch(`${base}/nope`)).text();
  assert.match(missing, /class="site-header/);
  assert.match(missing, /href="\/about"/);
  assert.match(missing, /noindex/);
  assert.match(await html('/about'), /class="skip-link" href="#content"/);
  assert.match(await html('/about'), /id="content"/);
  const contact = await html('/contact-us');
  for (const [frame] of contact.matchAll(/<iframe[^>]*>/g)) assert.match(frame, /title="[^"]+"/);
});

test('a blog post shows its author, dates and sources once an editor fills them in, and nothing before', async () => {
  const slug = 'the-ultimate-guide-to-choosing-the-right-roofing-material-for-your-home-or-business';
  assert.doesNotMatch(await html(`/blogs/${slug}`), /Written by|Sources<\/h2>/);
  await withEntry(cookie, 'resources', slug, {author_name: 'Test Author', published_on: '2026-01-05', updated_on: '2026-02-06', sources: 'First source\nSecond source'}, async () => {
    const body = await html(`/blogs/${slug}`);
    for (const text of ['Written by Test Author', 'Published 2026-01-05', 'Updated 2026-02-06', 'First source', 'Second source']) assert.ok(body.replace(/<!--[^>]*-->/g, '').includes(text), text);
    assert.equal(ld(body).find((item) => item['@type'] === 'BlogPosting').author.name, 'Test Author');
  });
});
