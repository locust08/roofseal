import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseInline, paragraphs} from '../src/content/format.ts';
import {withDefaults, mediaSrc, mediaAlt} from '../src/content/defaults.ts';
import {parseQuoteItems} from '../src/lib/links.ts';

test('emphasis and bold are split out', () => assert.deepEqual(parseInline('A *roof* by **us**'),
  [{text: 'A '}, {text: 'roof', mark: 'em'}, {text: ' by '}, {text: 'us', mark: 'strong'}]));
test('a closing marker may follow a space, as in the current headings', () =>
  assert.deepEqual(parseInline('*Experienced Specialists *Behind'),
    [{text: 'Experienced Specialists ', mark: 'em'}, {text: 'Behind'}]));
test('unmatched markers and angle brackets stay as text', () =>
  assert.deepEqual(parseInline('5 * 3 * 2 <b> & co*'), [{text: '5 * 3 * 2 <b> & co*'}]));
test('blank lines separate paragraphs', () => assert.deepEqual(paragraphs('one\r\n\r\ntwo\n'), ['one', 'two']));
test('empty values take the default', () => assert.deepEqual(
  withDefaults({a: null, b: '  ', c: [], d: 'kept'}, {a: 'A', b: 'B', c: [1], d: 'D'}),
  {a: 'A', b: 'B', c: [1], d: 'kept'}));
test('missing entry takes every default', () => assert.deepEqual(withDefaults(null, {a: 'A'}), {a: 'A'}));
test('image values resolve to the media file address', () => {
  assert.equal(mediaSrc({id: 'X', meta: {storageKey: 'X.webp'}}, '/f.png'), '/_emdash/api/media/file/X.webp');
  assert.equal(mediaSrc({id: 'X'}, '/f.png'), '/_emdash/api/media/file/X');
  assert.equal(mediaSrc({provider: 'external', id: 'X', src: 'https://a/b.png'}, '/f.png'), 'https://a/b.png');
  assert.equal(mediaSrc(null, '/f.png'), '/f.png');
});

test('a bundled image path is used as it is, and alt text falls back', () => {
  assert.equal(mediaSrc('/sites/roofseal/a.png', '/f.png'), '/sites/roofseal/a.png');
  assert.equal(mediaAlt({id: 'X', alt: 'New'}, 'Old'), 'New');
  assert.equal(mediaAlt({id: 'X', alt: ''}, 'Old'), 'Old');
});

test('saved quote items need a text id, a safe slug and a site image', () => {
  const item = {id: '01ABC', title: 'A', slug: 'a', image: '/_emdash/api/media/file/x.jpg'};
  assert.deepEqual(parseQuoteItems(JSON.stringify([item, item, {...item, id: 7}, {...item, id: 'b', image: 'https://elsewhere/x'}])), [item]);
  assert.deepEqual(parseQuoteItems(JSON.stringify([{...item, image: ''}])), [{...item, image: ''}]);
});
