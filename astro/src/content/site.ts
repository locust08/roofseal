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

export async function loadSite(): Promise<Site> {
  const [settings, primary, legal, ...footer] = await Promise.all([
    loadEntry("site_settings", "main", defaults),
    menu("primary"),
    menu("footer-legal"),
    menu("footer-quick"),
    menu("footer-metal"),
    menu("footer-doors"),
    menu("footer-resources"),
  ]);
  return {
    settings: settings.content,
    edit: settings.edit,
    menus: { primary: primary.items, legal: legal.items, footer },
  };
}
