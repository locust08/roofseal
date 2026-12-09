import { getEmDashEntry } from "emdash";
import { type EditAttr, withDefaults } from "./defaults";

/** One fixed entry: its values with bundled ones filled in, and the edit attributes (empty outside edit mode). */
export async function loadEntry<T extends Record<string, unknown>>(collection: string, slug: string, defaults: T) {
  const { entry, error } = await getEmDashEntry(collection, slug);
  if (error) console.error(`Could not load ${collection}/${slug}`, error);
  const proxy = entry?.edit as Record<string, EditAttr> | undefined;
  return {
    content: withDefaults(entry?.data as Record<string, unknown> | undefined, defaults),
    edit: Object.fromEntries(Object.keys(defaults).map((key) => [key, { ...proxy?.[key] }])) as Record<keyof T, EditAttr>,
  };
}
