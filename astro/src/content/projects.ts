import { getEmDashCollection } from "emdash";
import { byOrder, text, type Data } from "./catalogue";
import { mediaAlt, mediaSrc } from "./defaults";

export type Project = { id: string; title: string; location: string; image: string; alt: string };
export type PortfolioDivision = { slug: string; title: string; projects: Project[] };

/** The two divisions, in the order of the site's filters. Their names are fixed in code. */
export const portfolioDivisions = [
  { slug: "metal-roof", title: "Metal Roof" },
  { slug: "metal-doors-frames", title: "Metal Doors & Frame" },
] as const;

/** Every published project, grouped by division, each in display order (newest first among equals). */
export async function loadProjects(): Promise<PortfolioDivision[]> {
  const all: Data[] = [];
  for (let cursor: string | undefined; ;) {
    const page = await getEmDashCollection("projects", { status: "published", limit: 100, cursor });
    if (page.error) throw page.error;
    all.push(...page.entries.map((entry) => entry.data as unknown as Data));
    if (!(cursor = page.nextCursor)) break;
  }
  all.sort(byOrder);
  return portfolioDivisions.map((division) => ({
    ...division,
    projects: all
      .filter((project) => project.division === division.slug)
      .map((project) => ({
        id: project.id,
        title: text(project.title),
        location: text(project.location),
        image: mediaSrc(project.image, ""),
        alt: mediaAlt(project.image, text(project.title)),
      })),
  }));
}
