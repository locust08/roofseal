import type { Site } from "../../content/types";
import { SiteShell } from "../shared/site-shell";
import { CategoryPage, type CategoryPageProps } from "./CategoryPage";

export function CategoryRoot({ site, pathname, ...page }: CategoryPageProps & { site: Site; pathname: string }) {
  return (
    <SiteShell site={site} pathname={pathname}>
      <CategoryPage site={site} {...page} />
    </SiteShell>
  );
}
