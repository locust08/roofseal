// CSV in and out for the redirect manager, which has no import or export of its own.
const TYPES = [301, 302, 307, 308, 410, 451];
const GONE = [410, 451];

/** Rows as objects keyed by the header line. Values may be quoted. */
export function parseCsv(text) {
  const rows = [[]];
  for (const [, quoted, plain, end] of text.replace(/\r\n?/g, '\n').replace(/\n*$/, '\n').matchAll(/(?:"((?:[^"]|"")*)"|([^",\n]*))(,|\n)/g)) {
    rows.at(-1).push(quoted?.replace(/""/g, '"') ?? plain);
    if (end === '\n') rows.push([]);
  }
  const [header, ...body] = rows.slice(0, -1);
  return body.map((cells) => Object.fromEntries(header.map((key, index) => [key, cells[index] ?? ''])));
}

export function toCsv(rows, columns) {
  const cell = (value) => (/[",\n]/.test(String(value ?? '')) ? `"${String(value).replace(/"/g, '""')}"` : String(value ?? ''));
  return [columns, ...rows.map((row) => columns.map((key) => row[key]))].map((line) => line.map(cell).join(',')).join('\n') + '\n';
}

const sitePath = (value) => value.startsWith('/') && !value.startsWith('//') && !/[\s\\]/.test(value);
const trim = (path) => path.replace(/(.)\/$/, '$1');

/**
 * The rules to create. A row with no destination is one still to be decided. Sources lose their
 * trailing slash, because the site moves a slash address to the plain one before looking.
 */
export function plan(rows, existing) {
  const seen = new Set([...existing].map(trim));
  const rules = [];
  for (const [index, row] of rows.entries()) {
    const type = Number(row.type || 301);
    const gone = GONE.includes(type);
    if (!row.destination && !gone) continue;
    const fail = (why) => { throw new Error(`Row ${index + 2}: ${why}. Nothing was changed.`); };
    if (!TYPES.includes(type)) fail(`unknown type ${row.type}`);
    if (!sitePath(row.source ?? '')) fail('the source must be a path on this site');
    if (!gone && !sitePath(row.destination)) fail('the destination must be a path on this site');
    const source = trim(row.source);
    const destination = gone ? '' : trim(row.destination);
    if (source === destination || seen.has(source)) continue;
    seen.add(source);
    rules.push({source, destination, type});
  }
  return rules;
}
