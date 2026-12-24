import { blogCategories } from "./resource-links";
import { loadResources } from "./resources";
import { getMenu } from "emdash";
import seed from "../../seed/seed.json";
import { loadEntry } from "./entry";
import defaults from "./site-defaults.json";
import type { NavItem, Site } from "./types";

type SeedItem = { label: string; url: string; children?: SeedItem[] };
type MenuItem = { label: string; url: string; children: MenuItem[] };

const fromSeed = (items: SeedItem[]): NavItem[] =>
  items.map((item) => ({ label: item.label, href: item.url, children: fromSeed(item.children ?? []) }));
const fromMenu = (items: MenuItem[]): NavItem[] =>
  items.map((item) => ({ label: item.label, href: item.url, children: fromMenu(item.children) }));

// A menu that does not exist takes the seeded one; an emptied menu stays empty, as the editor left it.
async function menu(name: string) {
  const found = await getMenu(name);
  const seeded = seed.menus.find((candidate) => candidate.name === name)!;
  return found
    ? { title: found.label, items: fromMenu(found.items) }
    : { title: seeded.label, items: fromSeed(seeded.items) };
}

/** The site settings alone, for what every document head needs. */
export const loadSettings = () => loadEntry("site_settings", "main", defaults);

/** A blog category with no published post has no menu link until it has one. */
function withPosts(items: NavItem[], empty: Set<string>): NavItem[] {
  return items.filter((item) => !empty.has(item.href)).map((item) => ({ ...item, children: withPosts(item.children ?? [], empty) }));
}

export async function loadSite(): Promise<Site> {
  const [posts, settings, primary, legal, ...footer] = await Promise.all([
    loadResources("article"),
    loadSettings(),
    menu("primary"),
    menu("footer-legal"),
    menu("footer-quick"),
    menu("footer-metal"),
    menu("footer-doors"),
    menu("footer-resources"),
  ]);
  const empty = new Set<string>(blogCategories.filter((category) => !posts.some((post) => post.category === category.value)).map((category) => category.href));
  return {
    settings: settings.content,
    edit: settings.edit,
    menus: {
      primary: withPosts(primary.items, empty),
      legal: legal.items,
      footer: footer.map((column) => ({ ...column, items: withPosts(column.items, empty) })),
    },
  };
}
