import optimized from "../content/optimized-images.json" with { type: "json" };
import { thumb } from "./thumb.ts";

const WIDTHS = [480, 960, 1600];
const copies: Record<string, string> = optimized;

/** The address, and widths to choose from, for one content picture. */
export function picture(src: string, sizes = "100vw"): { src: string; srcSet?: string; sizes?: string } {
  if (src.startsWith("/_emdash/api/media/file/") && /\.(png|jpe?g|webp)$/i.test(src)) {
    return { src: thumb(src, WIDTHS.at(-1)!), srcSet: WIDTHS.map((width) => `${thumb(src, width)} ${width}w`).join(", "), sizes };
  }
  return { src: copies[src] ?? src };
}
