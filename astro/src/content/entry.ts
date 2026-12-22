import { getEmDashEntry } from "emdash";
import type { PanelSeo } from "../lib/seo";
import { type EditAttr, withDefaults } from "./defaults";

/** One fixed entry: its values with bundled ones filled in, and the edit attributes (empty outside edit mode). */
export async function loadEntry<T extends Record<string, unknown>>(collection: string, slug: string, defaults: T) {
  const { entry, error } = await getEmDashEntry(collection, slug);
  if (error) console.error(`Could not load ${collection}/${slug}`, error);
  const proxy = entry?.edit as Record<string, EditAttr> | undefined;
  return {
    /** What the editor set in the entry's SEO panel. */
    panel: (entry?.data as { seo?: PanelSeo } | undefined)?.seo,
    content: withDefaults(entry?.data as Record<string, unknown> | undefined, defaults),
    edit: Object.fromEntries(Object.keys(defaults).map((key) => [key, { ...proxy?.[key] }])) as Record<keyof T, EditAttr>,
  };
}
