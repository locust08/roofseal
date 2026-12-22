import { categoryHref, publishedCategorySlugs } from "./catalogue";
import { fixedRows, mediaSrc } from "./defaults";
import defaults from "./doors-frames-defaults.json";
import { loadEntry } from "./entry";

const text = (value: unknown) => (typeof value === "string" ? value : "");

export async function loadDoorsFrames() {
  const { content: raw, edit, panel } = await loadEntry("page_doors_frames", "doors-frames", defaults);
  const rows = fixedRows(raw.categories as Array<Record<string, unknown>>, defaults.categories as Array<Record<string, unknown>>);
  // A card shows only while its category is published.
  const visible = await publishedCategorySlugs(rows.map((row) => text(row.category)));
  const categories = rows
    .map((row, index) => ({ title: text(row.title), image: mediaSrc(row.image, defaults.categories[index].image), slug: text(row.category) }))
    .filter((card) => visible.has(card.slug))
    .map((card) => ({ ...card, href: categoryHref(card.slug) }));
  return { content: { ...raw, banner_image: mediaSrc(raw.banner_image, defaults.banner_image), categories }, edit, panel };
}
export type DoorsFramesView = Awaited<ReturnType<typeof loadDoorsFrames>>;
