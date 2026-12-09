import { createHmac } from "node:crypto";

/** The part of a D1 database these functions use. */
export interface D1Database {
  prepare(sql: string): D1Statement;
  batch(statements: D1Statement[]): Promise<unknown>;
}
interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
}

const DELIVERY = ["email", "sheet"].flatMap((channel) => [
  `${channel}_status TEXT NOT NULL DEFAULT 'pending'`,
  `${channel}_attempts INTEGER NOT NULL DEFAULT 0`,
  `${channel}_last_attempt_at TEXT`,
  `${channel}_next_attempt_at TEXT`,
  `${channel}_last_error TEXT`,
  `${channel}_provider_id TEXT`,
]);

/** The statements that create the two tables; the import script runs them before it writes. */
export const ENQUIRY_TABLE_SQL = [
  `CREATE TABLE IF NOT EXISTS rf_enquiries (
    id INTEGER PRIMARY KEY,
    reference TEXT UNIQUE NOT NULL,
    request_hash TEXT NOT NULL,
    kind TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    company TEXT NOT NULL,
    message TEXT NOT NULL,
    enquiry_type TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT '',
    project_type TEXT NOT NULL DEFAULT '',
    project_location TEXT NOT NULL DEFAULT '',
    estimated_requirements TEXT NOT NULL DEFAULT '',
    consent_at TEXT NOT NULL,
    consent_text TEXT NOT NULL,
    products TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'new',
    internal_notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    ${DELIVERY.join(",\n    ")}
  )`,
  "CREATE TABLE IF NOT EXISTS rf_enquiry_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, updated_at TEXT NOT NULL)",
];

const ready = new WeakSet<D1Database>();

/** Creates the two tables when they are missing; safe to call on every request. */
export async function ensureEnquiryTables(db: D1Database): Promise<void> {
  if (ready.has(db)) return;
  await db.batch(ENQUIRY_TABLE_SQL.map((sql) => db.prepare(sql)));
  ready.add(db);
}

/** One bucket per visitor address per 15 minutes; the address is hashed with a secret so it is not stored. */
export function limitKey(address: string, now: Date, secret: string): string {
  const window = Math.floor(now.getTime() / 900_000);
  return createHmac("sha256", secret).update(`${address}:${window}`).digest("hex");
}

/** Takes one of the five slots in the bucket; false when none is left. */
export async function reserveSlot(db: D1Database, key: string, now: Date): Promise<boolean> {
  const stamp = now.toISOString();
  await db.prepare("DELETE FROM rf_enquiry_limits WHERE updated_at < ?").bind(new Date(now.getTime() - 3_600_000).toISOString()).run();
  const row = await db
    .prepare("INSERT INTO rf_enquiry_limits (key, count, updated_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = count + 1, updated_at = excluded.updated_at WHERE count < 5 RETURNING key")
    .bind(key, stamp)
    .first();
  return row !== null;
}

export async function findByReference(db: D1Database, reference: string): Promise<{ request_hash: string } | null> {
  return db.prepare("SELECT request_hash FROM rf_enquiries WHERE reference = ?").bind(reference).first<{ request_hash: string }>();
}

export type EnquiryRow = {
  reference: string; requestHash: string; kind: string; name: string; email: string; phone: string; company: string; message: string;
  enquiryType: string; state: string; projectType: string; projectLocation: string; estimatedRequirements: string;
  consentText: string; products: { title: string; slug: string }[];
};

/** The unique reference makes a concurrent duplicate lose instead of failing. */
export async function insertEnquiry(db: D1Database, row: EnquiryRow, now: Date): Promise<"created" | "exists"> {
  const stamp = now.toISOString();
  const result = await db
    .prepare(
      `INSERT INTO rf_enquiries (reference, request_hash, kind, name, email, phone, company, message, enquiry_type, state, project_type, project_location,
        estimated_requirements, consent_at, consent_text, products, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(reference) DO NOTHING`,
    )
    .bind(row.reference, row.requestHash, row.kind, row.name, row.email, row.phone, row.company, row.message, row.enquiryType, row.state, row.projectType,
      row.projectLocation, row.estimatedRequirements, stamp, row.consentText, JSON.stringify(row.products), stamp, stamp)
    .run();
  return result.meta.changes > 0 ? "created" : "exists";
}
