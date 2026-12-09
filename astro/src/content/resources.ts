import { getEmDashCollection, getEmDashEntry } from "emdash";
import { edits, list, text, type Data } from "./catalogue";
import { type EditAttr, mediaAlt, mediaSrc } from "./defaults";

export const blogCategories = [
  { value: "article", label: "Articles", href: "/blogs/articles" },
  { value: "news", label: "News", href: "/blogs/news" },
  { value: "event", label: "Events", href: "/blogs/events" },
] as const;
export type BlogCategory = (typeof blogCategories)[number]["value"];

/** Approved, already darkened banner artwork. Titles without one keep the stock photo. */
export function bannerFor(title: string): string | undefined {
  const name: Record<string, string> = { Catalogues: "catalogue", Blogs: "blogs-articles-news-events", Articles: "blogs-articles-news-events", News: "blogs-articles-news-events", Events: "blogs-articles-news-events" };
  return name[title] && `/sites/roofseal/banners/dekstop-banner-${name[title]}.webp`;
}

export type ResourceView = {
  id: string;
  slug: string;
  title: string;
  type: "catalogue" | "material" | "article" | "gallery";
  category: BlogCategory;
  excerpt: string;
  cover: string;
  file: string;
};

const view = (data: Data): ResourceView => ({
  id: data.id,
  slug: data.slug,
  title: text(data.title),
  type: (text(data.type) || "article") as ResourceView["type"],
  category: (text(data.post_category) || "article") as BlogCategory,
  excerpt: text(data.excerpt),
  cover: mediaSrc(data.cover_image, ""),
  file: mediaSrc(data.file, ""),
});

export function resourceHref(resource: Pick<ResourceView, "slug" | "type" | "file">): string {
  if (resource.type === "catalogue" && resource.file) return resource.file;
  if (resource.slug === "bluescope-materials") return "/materials-from-bluescope-malaysia";
  return `/${resource.type === "article" ? "blogs" : "resources"}/${resource.slug}`;
}

/** Published resources by title; galleries are never listed. */
export async function loadResources(type?: ResourceView["type"], category?: BlogCategory): Promise<ResourceView[]> {
  const all: ResourceView[] = [];
  for (let cursor: string | undefined; ;) {
    const page = await getEmDashCollection("resources", { status: "published", limit: 100, cursor });
    if (page.error) throw page.error;
    all.push(...page.entries.map((entry) => view(entry.data as unknown as Data)));
    if (!(cursor = page.nextCursor)) break;
  }
  return all
    .filter((r) => r.type !== "gallery" && (!type || r.type === type) && (!category || r.category === category))
    .sort((a, b) => (a.title < b.title ? -1 : a.title > b.title ? 1 : 0));
}

const RESOURCE_EDITS = ["title", "excerpt", "cover_image"] as const;
export type ResourceEdit = Record<(typeof RESOURCE_EDITS)[number], EditAttr>;

type RichText = { _type: string; _key: string }[];
export type ResourceDetail = ResourceView & {
  content: RichText;
  files: { url: string; label: string }[];
  materials: { name: string; coatingMass: string; warranty: string }[];
  images: { url: string; alt: string }[];
  draft: boolean;
};

/** Null when there is no resource a visitor (or this preview) may see. */
export async function loadResource(slug: string) {
  const { entry, error } = await getEmDashEntry("resources", slug);
  if (error) throw error;
  if (!entry) return null;
  const data = entry.data as unknown as Data;
  const base = view(data);
  const attachments = list<{ file?: unknown; label?: unknown }>(data.attachments)
    .map((block) => ({ url: mediaSrc(block.file, ""), label: text(block.label) || text((block.file as { filename?: unknown } | undefined)?.filename) }));
  const resource: ResourceDetail = {
    ...base,
    content: list<RichText[number]>(data.content),
    files: [{ url: base.file, label: base.title }, ...attachments].filter((file) => file.url),
    materials: list(data.materials).map((m) => ({ name: text(m.name), coatingMass: text(m.coating_mass), warranty: text(m.warranty) })),
    images: list<{ image?: unknown }>(data.images).map((row) => ({ url: mediaSrc(row.image, ""), alt: mediaAlt(row.image, base.title) })).filter((image) => image.url),
    draft: data.status !== "published",
  };
  return {
    resource,
    seo: { title: text(data.seo_title) || base.title, description: text(data.seo_description) || base.excerpt || undefined },
    edit: edits(entry.edit, RESOURCE_EDITS),
  };
}
