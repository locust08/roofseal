import assert from 'node:assert/strict';
import {test} from 'node:test';
const base=process.env.CMS_TEST_BASE||'http://127.0.0.1:4398';
test('building diagram opens on Metal Roof System by default',async()=>{
 const r=await fetch(base+'/');assert.equal(r.status,200);const html=await r.text();
 assert.match(html,/id="building-product-information"[^>]*aria-label="Metal Roof System"/);
});
