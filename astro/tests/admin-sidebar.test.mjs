import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {test} from 'node:test';
import {promisify} from 'node:util';
import {adminCookie, api, base} from './helpers.mjs';

// The admin sidebar, top to bottom: [slug, label, folder].
const layout = [
  ['page_home', 'Home', 'Pages'],
  ['page_about', 'About', 'Pages'],
  ['page_why', 'Why Roofseal', 'Pages'],
  ['page_contact', 'Contact & quote', 'Pages'],
  ['page_banners', 'Listing page banners', 'Pages'],
  ['products', 'Products', 'Products'],
  ['categories', 'Categories', 'Products'],
  ['page_metal_roofing', 'Metal Roofing Division page', 'Products'],
  ['page_roof_covering', 'Roof Covering page', 'Products'],
  ['page_metal_roof_system', 'Metal Roof System page', 'Products'],
  ['page_doors_frames', 'Doors & Frames page', 'Products'],
  ['projects', 'Projects', null],
  ['resources', 'Resources', null],
  ['careers', 'Job openings', 'Careers'],
  ['page_careers', 'Careers page', 'Careers'],
  ['page_privacy', 'Privacy Policy', 'Legal'],
  ['page_terms', 'Terms & Conditions', 'Legal'],
  ['site_settings', 'Site settings', null],
];

const script = async () => (await promisify(execFile)('node', ['scripts/admin-sidebar.mjs'], {cwd: new URL('..', import.meta.url), env: {...process.env, BASE: base}})).stdout;

test('the sidebar script puts collections in their folders and order, and is safe to run again', async () => {
  const cookie = await adminCookie();
  const list = async () => (await api(cookie, 'GET', '/schema/collections')).items;
  const urls = async () => Object.fromEntries((await list()).map((c) => [c.slug, c.urlPattern ?? null]));
  const urlsBefore = await urls();

  // Start from a site that has drifted from the layout.
  await api(cookie, 'PUT', '/schema/collections/careers', {label: 'Career positions', group: null});
  await api(cookie, 'POST', '/schema/collections/reorder', {slugs: []});

  await script();
  assert.deepEqual((await list()).map((c) => [c.slug, c.label, c.group ?? null]), layout);
  assert.deepEqual(await urls(), urlsBefore);

  const again = await script();
  assert.match(again, /^unchanged: 18 collections\n$/);
});
