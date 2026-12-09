import type { D1Database } from "./enquiry-store";

export const STATUSES = ["new", "in-progress", "closed"] as const;
export const KINDS = ["contact", "quote"] as const;
export const PAGE_SIZE = 50;

export type ListRow = { id: number; created_at: string; kind: string; name: string; email: string; company: string; status: string; email_status: string; sheet_status: string };
export type Detail = Record<string, string | number | null> & { id: number };

const oneOf = <T extends string>(list: readonly T[], value: string | null) => list.find((item) => item === value);

export async function listEnquiries(db: D1Database, query: URLSearchParams) {
  const status = oneOf(STATUSES, query.get("status"));
  const kind = oneOf(KINDS, query.get("kind"));
  const where = [status && "status = ?", kind && "kind = ?"].filter(Boolean).join(" AND ");
  const args: string[] = [];
  if (status) args.push(status);
  if (kind) args.push(kind);
  const total = (await db.prepare(`SELECT COUNT(*) AS n FROM rf_enquiries${where ? ` WHERE ${where}` : ""}`).bind(...args).first<{ n: number }>())?.n ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Number.parseInt(query.get("page") ?? "1", 10) || 1));
  const { results } = await db
    .prepare(`SELECT id, created_at, kind, name, email, company, status, email_status, sheet_status FROM rf_enquiries${where ? ` WHERE ${where}` : ""} ORDER BY id DESC LIMIT ? OFFSET ?`)
    .bind(...args, PAGE_SIZE, (page - 1) * PAGE_SIZE)
    .all<ListRow>();
  return { rows: results, total, page, pages, status, kind };
}

export async function findEnquiry(db: D1Database, id: string): Promise<Detail | null> {
  if (!/^\d{1,12}$/.test(id)) return null;
  return db.prepare("SELECT * FROM rf_enquiries WHERE id = ?").bind(Number(id)).first<Detail>();
}

export const parseProducts = (value: unknown): { title: string; slug: string }[] => {
  try {
    const parsed: unknown = JSON.parse(String(value));
    return Array.isArray(parsed) ? parsed.filter((item): item is { title: string; slug: string } => typeof item?.title === "string" && typeof item?.slug === "string") : [];
  } catch { return []; }
};

/** The only two things an admin may change; everything submitted and every delivery field stays as saved. */
export async function updateEnquiry(db: D1Database, id: number, form: FormData): Promise<boolean> {
  const status = oneOf(STATUSES, String(form.get("status") ?? ""));
  const notes = form.get("internal_notes");
  if (!status || typeof notes !== "string" || notes.length > 5000) return false;
  await db.prepare("UPDATE rf_enquiries SET status = ?, internal_notes = ?, updated_at = ? WHERE id = ?").bind(status, notes, new Date().toISOString(), id).run();
  return true;
}

export const deleteEnquiry = (db: D1Database, id: number) => db.prepare("DELETE FROM rf_enquiries WHERE id = ?").bind(id).run();
