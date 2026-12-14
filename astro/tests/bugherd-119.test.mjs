import assert from 'node:assert/strict';
import {test} from 'node:test';
import {html} from './helpers.mjs';

const text = (body) => body.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const main = async () => (await html('/contact-us')).match(/<main[\s\S]*<\/main>/)[0];

test('#119 both locations are listed under the group name', async () => {
  const page = await main();
  assert.match(page, /aria-label="Roofseal Group of Companies"/);
  const shown = text(page);
  for (const part of [
    'Roofseal Resources (M) Sdn Bhd (200801001247)', 'Sales Showroom', 'Head Office / Factory',
    'Roofseal (M) Sdn Bhd (199001017705)', 'Roofseal Sealframe Marketing Sdn Bhd (202301037192)', 'Roofseal Sealframe Industries Sdn Bhd (202301037194)',
    'No.24, Jalan P6/3, Seksyen 6,', 'Latitude 2.971279, Longitude 101.830240', 'Latitude 2.958563, Longitude 101.809831',
    '+(6)012-751 9281 (Ms Syima)', '+(6)03-8724 7612 (H/Line)', 'Closed on every Sunday and selected PH',
  ]) assert.ok(shown.includes(part), part);
  assert.match(page, /href="tel:\+60387247612"/);
  assert.match(page, /href="https:\/\/waze\.to\/lr\/hw282vhyt1"/);
  assert.match(page, /href="https:\/\/waze\.to\/lr\/hw282udxu9"/);
});

test('#119 there is one map for each location', async () => {
  const maps = [...(await main()).matchAll(/<iframe[^>]*src="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  assert.deepEqual(maps, ['2.971279,101.830240', '2.958563,101.809831'].map((q) => `https://maps.google.com/maps?q=${q}&output=embed`));
});

test('#119 the footer no longer gives Sunday opening hours', async () => {
  const footer = text((await html('/')).match(/<footer[\s\S]*<\/footer>/)[0]);
  assert.match(footer, /Closed on every Sunday and selected PH/);
  assert.doesNotMatch(footer, /12\.30PM/);
});

test('#119 the four companies are listed once, under the group name, and not again in the location blocks', async () => {
  const page = await main();
  const names = ['Roofseal Resources (M) Sdn Bhd (200801001247)', 'Roofseal (M) Sdn Bhd (199001017705)', 'Roofseal Sealframe Marketing Sdn Bhd (202301037192)', 'Roofseal Sealframe Industries Sdn Bhd (202301037194)'];
  const heading = page.indexOf('aria-label="Roofseal Group of Companies"');
  const firstLocation = page.indexOf('Sales Showroom');
  let last = heading;
  for (const name of names) {
    assert.equal(page.split(name).length - 1, 1, `${name} appears once`);
    const at = page.indexOf(name);
    assert.ok(at > last && at < firstLocation, `${name} sits between the title and the first location`);
    last = at;
  }
});
