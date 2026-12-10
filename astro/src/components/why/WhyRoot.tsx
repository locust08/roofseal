import type { WhyView } from "../../content/why";
import type { Site } from "../../content/types";
import { SiteShell } from "../shared/site-shell";
import { WhyPage } from "./WhyPage";

export function WhyRoot({ site, pathname, page }: { site: Site; pathname: string; page: WhyView }) {
  return (
    <SiteShell site={site} pathname={pathname}>
      <WhyPage site={site} page={page} />
    </SiteShell>
  );
}
