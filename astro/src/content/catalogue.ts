import { getEmDashEntry, getEmDashReferences } from "emdash";
import { parseProductApplication, type ProductApplication } from "../lib/application";
import type { QuoteItem } from "../lib/links";
import type { PanelSeo } from "../lib/seo";
import { type EditAttr, mediaAlt, mediaSrc } from "./defaults";

export type Data = Record<string, unknown> & { id: string; slug: string; status: string };
export const text = (value: unknown) => (typeof value === "string" ? value : "");
export const list = <T = Record<string, unknown>>(value: unknown) => (Array.isArray(value) ? (value as T[]) : []);
export const edits = <K extends string>(edit: unknown, keys: readonly K[]) =>
  Object.fromEntries(keys.map((key) => [key, { ...(edit as Record<string, EditAttr> | undefined)?.[key] }])) as Record<K, EditAttr>;

const CATEGORY_PAGES: Record<string, string> = { "roof-covering": "/roof-covering", "metal-deck-roofing-sheets": "/metal-roof-system" };
export const categoryHref = (slug: string) => CATEGORY_PAGES[slug] ?? `/categories/${encodeURIComponent(slug)}`;

/** Every published entry a reference field points at, in the chosen order. */
export async function references(collection: string, id: string, field: string): Promise<Data[]> {
  const all: Data[] = [];
  for (let cursor: string | undefined; ;) {
    const page = await getEmDashReferences(collection, id, field, { limit: 100, cursor });
    if (page.error) throw page.error;
    all.push(...page.entries.map((entry) => entry.data as Data));
    if (!(cursor = page.nextCursor)) break;
  }
  // Editors can see drafts through references; pages list only what visitors may see.
  return all.filter((data) => data.status === "published");
}

/** Display order, then newest first, as on the current site. */
export const byOrder = (a: Data, b: Data) =>
  Number(a.display_order ?? 100) - Number(b.display_order ?? 100) || new Date(b.createdAt as string).getTime() - new Date(a.createdAt as string).getTime();

export type ProductCardView = QuoteItem & { href: string; category: string };

const gallery = (data: Data) => list<{ image?: unknown }>(data.gallery)
  .map((row) => ({ url: mediaSrc(row.image, ""), alt: mediaAlt(row.image, text(data.title)) }))
  .filter((image) => image.url);

export async function productCard(data: Data, categories?: Data[]): Promise<ProductCardView> {
  const own = categories ?? (await references("products", data.id, "categories"));
  return {
    id: data.id, title: text(data.title), slug: data.slug, href: `/products/${encodeURIComponent(data.slug)}`,
    image: mediaSrc(data.card_image, "") || gallery(data)[0]?.url || "",
    category: text(own[0]?.title) || "Products",
  };
}

export type ProductView = ProductCardView & {
  description: string;
  features: string[];
  sku: string;
  gallery: { url: string; alt: string }[];
  catalogue: string;
  categories: { label: string; href: string }[];
  specifications: { label: string; value: string }[];
  applicationInformation: ProductApplication | null;
  more: { title: string; body: string; contactAfter: string } | null;
};

const PRODUCT_EDITS = ["title", "description", "features", "gallery", "specifications", "more_title", "more_body", "more_contact_after"] as const;
export type ProductEdit = Record<(typeof PRODUCT_EDITS)[number], EditAttr>;

/** Null when there is no product a visitor (or this preview) may see. */
export async function loadProduct(slug: string) {
  const { entry, error } = await getEmDashEntry("products", slug);
  if (error) throw error;
  if (!entry) return null;
  const data = entry.data as unknown as Data;
  const categories = await references("products", data.id, "categories");
  const parents = (await Promise.all(categories.map((category) => references("categories", category.id, "parent")))).flat();
  const trail = [...new Map([...parents, ...categories].map((category) => [category.id, category])).values()];
  const related = (await references("products", data.id, "related"))
    .sort(byOrder)
    .slice(0, 4);
  const view: ProductView = {
    ...(await productCard(data, categories)),
    description: text(data.description),
    features: list<{ text?: unknown }>(data.features).map((row) => text(row.text)).filter(Boolean),
    sku: text(data.sku),
    gallery: gallery(data),
    catalogue: mediaSrc(data.catalogue, ""),
    categories: trail.map((category) => ({ label: text(category.title), href: categoryHref(category.slug) })),
    specifications: list<{ label?: unknown; value?: unknown }>(data.specifications).map((row) => ({ label: text(row.label), value: text(row.value) })),
    applicationInformation: parseProductApplication(data.application),
    more: text(data.more_title) ? { title: text(data.more_title), body: text(data.more_body), contactAfter: text(data.more_contact_after) } : null,
  };
  return {
    view,
    related: await Promise.all(related.map((product) => productCard(product))),
    panel: data.seo as PanelSeo | undefined,
    seo: { title: text(data.seo_title) || view.title, description: text(data.seo_description) || undefined },
    edit: edits(entry.edit, PRODUCT_EDITS),
  };
}

export type InfoColumn = { heading: string; body: string; bullets: string[]; contactAfter: string };
export type CategoryView = {
  slug: string;
  title: string;
  heading: string;
  description: string;
  banner: string;
  columns: InfoColumn[];
  image: { src: string; alt: string } | null;
};

const CATEGORY_EDITS = ["title", "heading", "description", "banner_image", "info_columns"] as const;
export type CategoryEdit = Record<(typeof CATEGORY_EDITS)[number], EditAttr>;

/** A category as a card in a grid. */
export const categoryCard = (data: Data) => ({ id: data.id, title: text(data.title), href: categoryHref(data.slug), image: mediaSrc(data.card_image, "") });

/** Null when there is no category a visitor (or this preview) may see. */
export async function loadCategory(slug: string) {
  const { entry, error } = await getEmDashEntry("categories", slug);
  if (error) throw error;
  if (!entry) return null;
  const data = entry.data as unknown as Data;
  const [subcategories, products] = await Promise.all([
    references("categories", data.id, "children"),
    references("categories", data.id, "products"),
  ]);
  const image = mediaSrc(data.info_image, "");
  const view: CategoryView = {
    slug: data.slug,
    title: text(data.title),
    heading: text(data.heading),
    description: text(data.description),
    banner: mediaSrc(data.banner_image, ""),
    columns: list(data.info_columns).map((column) => ({
      heading: text(column.heading),
      body: text(column.body),
      bullets: text(column.bullets).split("\n").map((line) => line.trim()).filter(Boolean),
      contactAfter: text(column.contact_after),
    })),
    image: image ? { src: image, alt: mediaAlt(data.info_image, "") } : null,
  };
  return {
    view,
    subcategories: subcategories.sort(byOrder).map(categoryCard),
    faqs: list(data.faqs).map((faq) => ({ question: text(faq.question), answer: text(faq.answer), group: text(faq.group) })),
    products: await Promise.all(products.sort(byOrder).map((product) => productCard(product))),
    panel: data.seo as PanelSeo | undefined,
    seo: { title: text(data.seo_title) || view.title, description: text(data.seo_description) || undefined },
    edit: edits(entry.edit, CATEGORY_EDITS),
  };
}

/** Of these category slugs, the ones a visitor (or this preview) may see. */
export async function publishedCategorySlugs(slugs: string[]): Promise<Set<string>> {
  const found = await Promise.all(slugs.map(async (slug) => ((await getEmDashEntry("categories", slug)).entry ? slug : null)));
  return new Set(found.filter((slug): slug is string => slug !== null));
}
