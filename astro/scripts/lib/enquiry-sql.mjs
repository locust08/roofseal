// SQL for copying the current site's enquiries into rf_enquiries.
import {ENQUIRY_TABLE_SQL} from '../../src/lib/enquiry-store.ts';

/** One SQL value. Text is quoted with doubled quotes; nothing else in a value can end the string. */
export function sqlLiteral(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('Not a finite number: ' + value);
    return String(value);
  }
  const text = String(value);
  if (text.includes('\u0000')) throw new Error('A NUL character cannot be written to SQL.');
  return `'${text.replaceAll("'", "''")}'`;
}

const text = (value) => value ?? '';
const CHANNELS = ['email', 'sheet'];

/** The rf_enquiries columns for one row of the current site's `enquiries` table. */
export function toRow(row, products) {
  const out = {
    reference: row.reference, request_hash: row.request_hash, kind: row.kind, name: row.name, email: row.email, phone: text(row.phone), company: text(row.company),
    message: row.message, enquiry_type: text(row.enquiry_type), state: text(row.state), project_type: text(row.project_type),
    project_location: text(row.project_location), estimated_requirements: text(row.estimated_requirements), consent_at: row.consent_at, consent_text: row.consent_text,
    products: JSON.stringify(products.map((product) => ({title: product.title, slug: text(product.slug)}))),
    status: row.status ?? 'new', internal_notes: text(row.internal_notes), created_at: row.created_at, updated_at: row.updated_at ?? row.created_at,
  };
  for (const channel of CHANNELS) {
    out[`${channel}_status`] = row[`${channel}_delivery_status`] ?? 'pending';
    out[`${channel}_attempts`] = row[`${channel}_delivery_attempts`] ?? 0;
    for (const field of ['last_attempt_at', 'next_attempt_at', 'last_error', 'provider_id']) out[`${channel}_${field}`] = row[`${channel}_delivery_${field}`] ?? null;
  }
  return out;
}

/** The whole script: create the tables, then insert each enquiry once (the reference is unique, so a second run adds nothing). */
export function enquiryImportSql({enquiries, products}) {
  const byParent = Map.groupBy(products, (product) => product._parent_id);
  const ordered = [...enquiries].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)) || a.id - b.id);
  const statements = ENQUIRY_TABLE_SQL.map((sql) => `${sql};`);
  for (const row of ordered) {
    const own = (byParent.get(row.id) ?? []).sort((a, b) => a._order - b._order);
    const values = toRow(row, own);
    const columns = Object.keys(values);
    statements.push(`INSERT OR IGNORE INTO rf_enquiries (${columns.join(', ')}) VALUES (${columns.map((column) => sqlLiteral(values[column])).join(', ')});`);
  }
  return statements.join('\n') + '\n';
}

export function summarise({enquiries}) {
  const count = (field) => enquiries.reduce((all, row) => ({...all, [row[field] ?? 'new']: (all[row[field] ?? 'new'] ?? 0) + 1}), {});
  return {enquiries: enquiries.length, byStatus: count('status'), byKind: count('kind')};
}
