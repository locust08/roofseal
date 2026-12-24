import defaults from "./banners-defaults.json";
import { mediaSrc } from "./defaults";
import { loadEntry } from "./entry";

export type BannerSlug = keyof typeof defaults;

/** One listing page's banner and intro, with bundled values where the entry is missing or a field is empty. */
export async function loadBanner(slug: BannerSlug) {
  const fallback = defaults[slug];
  const { content, edit, panel } = await loadEntry("page_banners", slug, fallback);
  // A banner image is finished, already darkened artwork; without one the page keeps the stock photo.
  return { content: { ...content, image: mediaSrc(content.image, fallback.image) }, edit, panel };
}

export type BannerView = Awaited<ReturnType<typeof loadBanner>>;

/** The portfolio entry names its division with {Division} (as written) and {division} (lower case). */
export function forDivision(text: string, title: string) {
  return text.replaceAll("{Division}", title).replaceAll("{division}", title.toLowerCase());
}
