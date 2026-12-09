import type { MaterialsView } from "../../content/materials";
import type { Site } from "../../content/types";
import { SiteShell } from "../shared/site-shell";
import { BluescopeMaterialsPage } from "./BluescopeMaterialsPage";

export function MaterialsRoot({ site, pathname, page }: { site: Site; pathname: string; page: MaterialsView }) {
  return (
    <SiteShell site={site} pathname={pathname}>
      <BluescopeMaterialsPage site={site} page={page} />
    </SiteShell>
  );
}
