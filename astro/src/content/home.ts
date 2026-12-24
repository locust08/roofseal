import { getEmDashEntry } from "emdash";
import { categoryHref, text } from "./catalogue";
import { fixedRows, mediaSrc } from "./defaults";
import { loadEntry } from "./entry";
import defaults from "./home-defaults.json";
import { loadProjects } from "./projects";

/** Where each building marker sits on the artwork (out of 1240 × 800), and its brand. These stay in code. */
export const markerPositions: Record<string, { x: number; y: number; brand?: "roofseal" | "fixfas" | "sealframe" }> = {
  glasswool: { x: 514, y: 94 },
  "aluminium-foil": { x: 620, y: 94 },
  "trusses-system": { x: 778, y: 134 },
  "shingles-roof": { x: 966, y: 436 },
  "gutter-system": { x: 864, y: 436, brand: "fixfas" },
  "skylight-roofing-sheet": { x: 554, y: 456 },
  "metal-roof-system": { x: 463, y: 264, brand: "roofseal" },
  fasteners: { x: 386, y: 134 },
  "c-purlins": { x: 687, y: 163 },
  "roofing-mesh": { x: 726, y: 94 },
  "metal-door-frame": { x: 645, y: 317, brand: "sealframe" },
};

export type BuildingMarker = { key: string; label: string; x: number; y: number; href: string; image: string; brand?: "roofseal" | "fixfas" | "sealframe" };

type Row = Record<string, unknown>;

/** A marker is shown only while its category or product is published; its position comes from the code table. */
async function resolveMarkers(rows: Row[]): Promise<BuildingMarker[]> {
  const seen = new Set<string>();
  const resolved = await Promise.all(rows.map(async (row, index): Promise<BuildingMarker | null> => {
    const fallback = defaults.markers[index];
    const key = text(row.key) in markerPositions ? text(row.key) : fallback.key;
    if (seen.has(key)) return null;
    seen.add(key);
    const type = text(row.target_type) === "product" ? "product" : "category";
    const slug = text(row.target_slug);
    if (!slug) return null;
    const { entry } = await getEmDashEntry(type === "product" ? "products" : "categories", slug);
    if (!entry) return null;
    return {
      key,
      label: text(row.label),
      ...markerPositions[key],
      href: type === "product" ? `/products/${encodeURIComponent(slug)}` : categoryHref(slug),
      image: mediaSrc(row.image, fallback.image),
    };
  }));
  return resolved.filter((marker): marker is BuildingMarker => marker !== null);
}

export async function loadHome() {
  const [{ content: raw, edit, panel }, divisions] = await Promise.all([loadEntry("page_home", "home", defaults), loadProjects()]);
  const rows = (key: "hero_cards" | "credentials" | "divisions" | "brands" | "markers") => fixedRows(raw[key], defaults[key] as Row[]);
  const markers = await resolveMarkers(rows("markers"));
  const content = {
    ...raw,
    hero_cards: rows("hero_cards").map((row, i) => ({ label: text(row.label), image: mediaSrc(row.image, defaults.hero_cards[i].image) })),
    credentials: rows("credentials").map((row, i) => ({ label: text(row.label), image: mediaSrc(row.image, defaults.credentials[i].image) })),
    divisions: rows("divisions").map((row, i) => ({ title: text(row.title), text: text(row.text), image: mediaSrc(row.image, defaults.divisions[i].image), hover: mediaSrc(row.hover_image, defaults.divisions[i].hover_image) })),
    brands: rows("brands").map((row, i) => ({ title: text(row.title), name: text(row.name), text: text(row.text), image: mediaSrc(row.image, defaults.brands[i].image), hover: mediaSrc(row.hover_image, defaults.brands[i].hover_image) })),
    first_marker: raw.first_marker,
  };
  return { content, edit, panel, markers, projects: divisions };
}
export type HomeView = Awaited<ReturnType<typeof loadHome>>;
