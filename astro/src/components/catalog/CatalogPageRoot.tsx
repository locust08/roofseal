import type { CoveringView, DivisionView, SystemView } from "../../content/catalog-pages";
import type { Site } from "../../content/types";
import { SiteShell } from "../shared/site-shell";
import { CoveringPage, DivisionPage, SystemPage } from "./CatalogPages";

type Page = { kind: "division"; page: DivisionView } | { kind: "covering"; page: CoveringView } | { kind: "system"; page: SystemView };

export function CatalogPageRoot({ site, pathname, ...rest }: { site: Site; pathname: string } & Page) {
  return (
    <SiteShell site={site} pathname={pathname}>
      <main>
        {rest.kind === "division" ? <DivisionPage site={site} page={rest.page} />
          : rest.kind === "covering" ? <CoveringPage site={site} page={rest.page} />
          : <SystemPage site={site} page={rest.page} />}
      </main>
    </SiteShell>
  );
}
