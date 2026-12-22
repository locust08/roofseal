// Replaces EmDash's sitemap, which lists only collections with an SEO panel, at addresses this site does not use.
import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { getEmDashCollection, getEmDashEntry } from "emdash";
import { getDb } from "emdash/runtime";
import { categoryHref, type Data } from "../content/catalogue";
import { loadResources } from "../content/resources";
import { resourceHref } from "../content/resource-links";
import { portfolioDivisions } from "../content/projects";
import { publicOrigin } from "../lib/public-origin";
import { canonicalUrl, type PanelSeo } from "../lib/seo";

type Listed = Data & { updatedAt?: Date | string };

/** The SEO panels of one collection, by entry id. Listing a collection does not bring them. */
async function panels(collection: string): Promise<Map<string, PanelSeo>> {
  const db = await getDb();
  const rows = await db.selectFrom("_emdash_seo").select(["content_id", "seo_canonical", "seo_no_index"]).where("collection", "=", collection).execute();
  return new Map(rows.map((row) => [row.content_id, { canonical: row.seo_canonical, noIndex: row.seo_no_index === 1 }]));
}

/** The fixed pages that may be indexed, each with the entry that holds its SEO panel. */
const FIXED: [path: string, collection: string, slug: string][] = [
  ["/", "page_home", "home"],
  ["/about", "page_about", "about"],
  ["/why-roofseal", "page_why", "why"],
  ["/metal-roofing-division", "page_metal_roofing", "metal-roofing"],
  ["/doors-frames-division", "page_doors_frames", "doors-frames"],
  ["/contact-us", "page_contact", "contact"],
  ["/catalogues", "page_banners", "catalogues"],
  ["/resources", "page_banners", "resources"],
  ["/blogs", "page_banners", "blogs"],
  ...portfolioDivisions.map((division): [string, string, string] => [`/portfolio/${division.slug}`, "page_banners", "portfolio"]),
];
/** Pages that exist only while their category is published. */
const CATEGORY_PAGES: [path: string, category: string, collection: string, slug: string][] = [
  ["/roof-covering", "roof-covering", "page_roof_covering", "roof-covering"],
  ["/metal-roof-system", "metal-deck-roofing-sheets", "page_metal_roof_system", "metal-roof-system"],
];

async function published(collection: string): Promise<Listed[]> {
  const all: Listed[] = [];
  for (let cursor: string | undefined; ;) {
    const page = await getEmDashCollection(collection, { status: "published", limit: 100, cursor });
    if (page.error) throw page.error;
    all.push(...page.entries.map((entry) => entry.data as unknown as Listed));
    if (!(cursor = page.nextCursor)) return all;
  }
}

export const GET: APIRoute = async ({ url }) => {
  const origin = publicOrigin((env as unknown as Record<string, string | undefined>).EMDASH_SITE_URL, url.origin, true)!;
  const found = new Map<string, string | undefined>();
  // An entry asked to stay out of search, or naming another address as the real one, is not listed.
  const add = (path: string, panel?: PanelSeo, updated?: Date | string) => {
    const address = canonicalUrl(origin, path);
    if (panel?.noIndex || canonicalUrl(origin, path, panel?.canonical) !== address) return;
    found.set(address, updated ? new Date(updated).toISOString() : undefined);
  };
  const panelOf = async (collection: string, slug: string) =>
    ((await getEmDashEntry(collection, slug)).entry?.data as { seo?: PanelSeo } | undefined)?.seo;

  for (const [path, collection, slug] of FIXED) add(path, await panelOf(collection, slug));

  const [categories, products, resourceEntries, resources, categoryPanels, productPanels, resourcePanels] = await Promise.all([
    published("categories"), published("products"), published("resources"), loadResources(),
    panels("categories"), panels("products"), panels("resources"),
  ]);
  for (const [path, category, collection, slug] of CATEGORY_PAGES)
    if (categories.some((entry) => entry.slug === category)) add(path, await panelOf(collection, slug));
  const own = new Set(CATEGORY_PAGES.map(([path]) => path));
  for (const entry of categories) if (!own.has(categoryHref(entry.slug))) add(categoryHref(entry.slug), categoryPanels.get(entry.id), entry.updatedAt);
  for (const entry of products) add(`/products/${encodeURIComponent(entry.slug)}`, productPanels.get(entry.id), entry.updatedAt);

  const entries = new Map(resourceEntries.map((entry) => [entry.id, entry]));
  for (const resource of resources) {
    const path = resourceHref(resource);
    // A catalogue's address is its file, not a page.
    if (resource.type === "catalogue") continue;
    add(path, resourcePanels.get(resource.id), entries.get(resource.id)?.updatedAt);
  }
  // A listing with nothing in it is kept out, as its page says.
  for (const [category, slug] of [["article", "articles"], ["news", "news"], ["event", "events"]] as const)
    if (resources.some((resource) => resource.type === "article" && resource.category === category))
      add(`/blogs/${slug}`, await panelOf("page_banners", slug));

  const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const body = [...found].map(([loc, updated]) => `<url><loc>${escape(loc)}</loc>${updated ? `<lastmod>${updated}</lastmod>` : ""}</url>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body.join("\n")}\n</urlset>\n`, {
    headers: { "content-type": "application/xml; charset=utf-8" },
  });
};
