import { getEmDashEntry } from "emdash";
import { categoryCard, loadCategory, type Data } from "./catalogue";
import metalRoofingDefaults from "./metal-roofing-defaults.json";
import roofCoveringDefaults from "./roof-covering-defaults.json";
import systemDefaults from "./metal-roof-system-defaults.json";
import { fixedRows, mediaSrc } from "./defaults";
import { loadEntry } from "./entry";

/** The categories of the division page, in the order the site shows them. */
const DIVISION_ORDER = ["roof-covering", "insulation", "gutter-roof-component", "skylights", "structural"];

export async function loadDivision() {
  const { content, edit, panel } = await loadEntry("page_metal_roofing", "metal-roofing", metalRoofingDefaults);
  const found = await Promise.all(DIVISION_ORDER.map(async (slug) => (await getEmDashEntry("categories", slug)).entry));
  const categories = found.filter((entry) => entry).map((entry) => categoryCard(entry!.data as unknown as Data));
  return { content: { ...content, banner_image: mediaSrc(content.banner_image, metalRoofingDefaults.banner_image) }, edit, panel, categories };
}

/** Null when the category is not visible: the page is then a 404, as on the live site. */
export async function loadCovering() {
  const [category, page] = await Promise.all([loadCategory("roof-covering"), loadEntry("page_roof_covering", "roof-covering", roofCoveringDefaults)]);
  if (!category) return null;
  const { content, edit, panel } = page;
  return { content: { ...content, banner_image: mediaSrc(content.banner_image, roofCoveringDefaults.banner_image) }, edit, panel, description: category.view.description, categories: category.subcategories, faqs: category.faqs };
}

export async function loadSystem() {
  const [category, page] = await Promise.all([loadCategory("metal-deck-roofing-sheets"), loadEntry("page_metal_roof_system", "metal-roof-system", systemDefaults)]);
  if (!category) return null;
  const { content, edit, panel } = page;
  const types = fixedRows(content.types, systemDefaults.types).map((row) => String(row.text));
  return { content: { ...content, banner_image: mediaSrc(content.banner_image, systemDefaults.banner_image), types }, edit, panel, description: category.view.description, products: category.products };
}

export type DivisionView = NonNullable<Awaited<ReturnType<typeof loadDivision>>>;
export type CoveringView = NonNullable<Awaited<ReturnType<typeof loadCovering>>>;
export type SystemView = NonNullable<Awaited<ReturnType<typeof loadSystem>>>;
