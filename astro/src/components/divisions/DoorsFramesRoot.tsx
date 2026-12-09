import type { DoorsFramesView } from "../../content/doors-frames";
import type { Site } from "../../content/types";
import { SiteShell } from "../shared/site-shell";
import { DoorsFramesPage } from "./DoorsFramesPage";

export function DoorsFramesRoot({ site, pathname, page }: { site: Site; pathname: string; page: DoorsFramesView }) {
  return (
    <SiteShell site={site} pathname={pathname}>
      <DoorsFramesPage site={site} page={page} />
    </SiteShell>
  );
}
