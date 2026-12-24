import defaults from "./about-defaults.json";
import { mediaAlt, mediaSrc } from "./defaults";
import { loadEntry } from "./entry";

type Row = Record<string, unknown>;
const text = (value: unknown) => (typeof value === "string" ? value : "");

const images = {
  collage_top: "Roofseal manufacturing facility",
  collage_bottom: "Roofseal metal roofing manufacturing",
  collage_right: "Roofseal industrial roofing",
  team_photo: "Roofseal team",
} as const;

/** Entry values resolved to plain strings, so the components never see a null or an EmDash image. */
export async function loadAbout() {
  const { content: raw, edit, panel } = await loadEntry("page_about", "about", defaults);
  const rows = (key: "values" | "cert_logos" | "certificates" | "milestones" | "esg") => raw[key] as Row[];
  const image = (key: keyof typeof images) => ({
    src: mediaSrc(raw[key], defaults[key]),
    alt: mediaAlt(raw[key], images[key]),
  });
  // A row's own image wins; a row without one takes the bundled image in the same place.
  const rowImage = (row: Row, index: number, fallback: Array<{ image: string }>) => mediaSrc(row.image, fallback[index]?.image ?? "");
  const content = {
    ...raw,
    collage_top: image("collage_top"),
    collage_bottom: image("collage_bottom"),
    collage_right: image("collage_right"),
    team_photo: image("team_photo"),
    values: rows("values").map((row) => ({ label: text(row.label) })),
    cert_logos: rows("cert_logos").map((row, i) => ({ image: rowImage(row, i, defaults.cert_logos), alt: text(row.alt) })),
    certificates: rows("certificates").map((row, i) => ({ image: rowImage(row, i, defaults.certificates), alt: text(row.alt) })),
    milestones: rows("milestones").map((row, i) => ({ year: text(row.year), text: text(row.text), image: rowImage(row, i, defaults.milestones) })),
    esg: rows("esg").map((row, i) => ({ title: text(row.title), bullets: text(row.bullets), image: rowImage(row, i, defaults.esg) })),
  };
  return { content, edit, panel };
}

export type AboutContent = Awaited<ReturnType<typeof loadAbout>>["content"];
