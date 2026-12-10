// Safe for the browser: no CMS imports here.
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

export function resourceHref(resource: Pick<ResourceView, "slug" | "type" | "file">): string {
  if (resource.type === "catalogue" && resource.file) return resource.file;
  if (resource.slug === "bluescope-materials") return "/materials-from-bluescope-malaysia";
  return `/${resource.type === "article" ? "blogs" : "resources"}/${resource.slug}`;
}
