import { fixedRows, mediaSrc } from "./defaults";
import defaults from "./why-defaults.json";
import { loadEntry } from "./entry";

export async function loadWhy() {
  const { content: raw, edit, panel } = await loadEntry("page_why", "why", defaults);
  return { content: { ...raw, banner_image: mediaSrc(raw.banner_image, defaults.banner_image), benefits: fixedRows(raw.benefits, defaults.benefits) }, edit, panel };
}
export type WhyView = Awaited<ReturnType<typeof loadWhy>>;
