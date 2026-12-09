import assert from 'node:assert/strict';
import {test} from 'node:test';
import {toPortableText} from '../scripts/lib/lexical.mjs';

const root = (...children) => ({root: {type: 'root', children}});
const text = (value, format = 0) => ({type: 'text', text: value, format});
const p = (...children) => ({type: 'paragraph', children});
const plain = (blocks) => blocks.map((b) => [b.style, b.listItem, b.children.map((c) => c.text).join('')]);

test('headings and paragraphs keep their text and level', () => {
  const blocks = toPortableText(root({type: 'heading', tag: 'h3', children: [text('Title')]}, p(text('One'), {type: 'linebreak'}, text('Two'))), 'x');
  assert.deepEqual(plain(blocks), [['h3', undefined, 'Title'], ['normal', undefined, 'One\nTwo']]);
  assert.equal(new Set(blocks.flatMap((b) => [b._key, ...b.children.map((c) => c._key)])).size, 6);
  assert.deepEqual(toPortableText(null, 'x'), []);
});

test('bold, links and lists convert', () => {
  const [para, first, second] = toPortableText(root(
    p(text('bold', 1), text('both', 3), {type: 'link', fields: {url: '/contact-us'}, children: [text('go')]}),
    {type: 'list', listType: 'number', children: [{type: 'listitem', children: [text('a')]}, {type: 'listitem', children: [text('b')]}]},
  ), 'x');
  assert.deepEqual(para.children[0].marks, ['strong']);
  assert.deepEqual(para.children[1].marks, ['strong', 'em']);
  assert.equal(para.markDefs[0].href, '/contact-us');
  assert.deepEqual(para.children[2].marks, [para.markDefs[0]._key]);
  assert.deepEqual([first.listItem, first.level, second.children[0].text], ['number', 1, 'b']);
});

test('an unknown node stops with the record name', () => {
  assert.throws(() => toPortableText(root({type: 'table', children: []}), 'resources/x'), /resources\/x.*table/);
  assert.throws(() => toPortableText(root(p(text('a', 64))), 'resources/x'), /resources\/x.*format/);
});
