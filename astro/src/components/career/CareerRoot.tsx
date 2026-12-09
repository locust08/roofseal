import type { CareerPosition } from "../../content/careers";
import type { Site } from "../../content/types";
import { SiteShell } from "../shared/site-shell";
import { CareerPage } from "./CareerPage";

export function CareerRoot({ site, pathname, positions }: { site: Site; pathname: string; positions: CareerPosition[] }) {
  return (
    <SiteShell site={site} pathname={pathname}>
      <CareerPage site={site} positions={positions} />
    </SiteShell>
  );
}
