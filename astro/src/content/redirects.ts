import { getDb } from "emdash/runtime";

/** The new slug of a renamed resource, from the redirect EmDash wrote when it was renamed. */
export async function renamedResource(slug: string): Promise<string | null> {
  const db = await getDb();
  const found = await db.selectFrom("_emdash_redirects").select("destination").where("source", "=", `/resources/${slug}`).where("enabled", "=", 1).executeTakeFirst();
  return found?.destination.match(/^\/resources\/([^/?#]+)$/)?.[1] ?? null;
}
