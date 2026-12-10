import type { EditAttr } from "./defaults";
import type defaults from "./site-defaults.json";

export type NavItem = { label: string; href: string; children: NavItem[] };
export type SiteSettings = typeof defaults;
export type Site = {
  settings: SiteSettings;
  edit: Record<keyof SiteSettings, EditAttr>;
  menus: { primary: NavItem[]; footer: Array<{ title: string; items: NavItem[] }>; legal: NavItem[] };
};
