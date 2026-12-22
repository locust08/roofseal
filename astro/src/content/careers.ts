import { getEmDashCollection, getEmDashEntry } from "emdash";
import { byOrder, text, type Data } from "./catalogue";
import careerDefaults from "./careers-defaults.json";
import { fixedRows } from "./defaults";
import { loadEntry } from "./entry";

export type CareerPosition = {
  id: string;
  slug: string;
  title: string;
  department: string;
  location: string;
  employmentType: string;
  summary: string;
  description: string;
  responsibilities: string;
  requirements: string;
};

/** Published positions in display order. Editorial notes stay behind. */
export async function loadCareers(): Promise<CareerPosition[]> {
  const all: Data[] = [];
  for (let cursor: string | undefined; ;) {
    const page = await getEmDashCollection("careers", { status: "published", limit: 100, cursor });
    if (page.error) throw page.error;
    all.push(...page.entries.map((entry) => entry.data as unknown as Data));
    if (!(cursor = page.nextCursor)) break;
  }
  return all.sort(byOrder).map(view);
}

/** One position a visitor, or this preview, may see. */
export async function loadPosition(slug: string): Promise<CareerPosition | null> {
  const { entry, error } = await getEmDashEntry("careers", slug);
  if (error) throw error;
  return entry ? view(entry.data as unknown as Data) : null;
}

function view(data: Data): CareerPosition {
  return {
    id: data.id,
    slug: data.slug,
    title: text(data.title),
    department: text(data.department),
    location: text(data.location),
    employmentType: text(data.employment_type),
    summary: text(data.summary),
    description: text(data.description),
    responsibilities: text(data.responsibilities),
    requirements: text(data.requirements),
  };
}

/** The careers page's own text, with bundled values where a field is empty. */
export async function loadCareerPage() {
  const { content, edit, panel } = await loadEntry("page_careers", "careers", careerDefaults);
  return { content: { ...content, benefits: fixedRows(content.benefits, careerDefaults.benefits) }, edit, panel };
}
export type CareerPageView = Awaited<ReturnType<typeof loadCareerPage>>;
