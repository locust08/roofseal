// Converts the current editor's rich text (Lexical) to Portable Text.
// Anything not handled stops the migration, so no content is silently dropped.

const MARKS = [[1, 'strong'], [2, 'em'], [4, 'strike-through'], [8, 'underline'], [16, 'code']];
const KNOWN = MARKS.reduce((all, [bit]) => all | bit, 0);

/** @returns Portable Text blocks; `record` names the entry in errors. */
export function toPortableText(content, record) {
  const blocks = [];
  let count = 0;
  const key = () => `k${++count}`;
  const stop = (what) => { throw new Error(`${record}: cannot convert ${what}`); };

  function spans(nodes, block, marks = []) {
    for (const node of nodes) {
      if (node.type === 'text') {
        if (node.format & ~KNOWN) stop(`text format ${node.format}`);
        block.children.push({_type: 'span', _key: key(), text: node.text, marks: [...MARKS.filter(([bit]) => node.format & bit).map(([, mark]) => mark), ...marks]});
      } else if (node.type === 'linebreak' || node.type === 'tab') {
        block.children.push({_type: 'span', _key: key(), text: node.type === 'tab' ? '\t' : '\n', marks: [...marks]});
      } else if (node.type === 'link' || node.type === 'autolink') {
        const href = node.fields?.url ?? node.url;
        if (!href) stop('a link without an address');
        const _key = key();
        block.markDefs.push({_key, _type: 'link', href});
        spans(node.children, block, [...marks, _key]);
      } else stop(`a ${node.type} inside text`);
    }
  }

  function add(children, style, list) {
    const block = {_type: 'block', _key: key(), style, markDefs: [], children: [], ...list};
    spans(children, block);
    blocks.push(block);
  }

  function addList(node, level) {
    const listItem = node.listType === 'number' ? 'number' : 'bullet';
    for (const item of node.children) {
      const nested = item.children.filter((child) => child.type === 'list');
      const inline = item.children.filter((child) => child.type !== 'list');
      if (inline.length) add(inline, 'normal', {listItem, level});
      for (const list of nested) addList(list, level + 1);
    }
  }

  for (const node of content?.root?.children ?? []) {
    if (node.type === 'paragraph') add(node.children, 'normal');
    else if (node.type === 'heading') add(node.children, node.tag);
    else if (node.type === 'list') addList(node, 1);
    else stop(`a ${node.type}`);
  }
  return blocks;
}
