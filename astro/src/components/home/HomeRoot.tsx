import type { HomeView } from "../../content/home";
import type { Site } from "../../content/types";
import { SiteShell } from "../shared/site-shell";
import { HomePage } from "./HomePage";

export function HomeRoot({ site, pathname, ...page }: HomeView & { site: Site; pathname: string }) {
  return (
    <SiteShell site={site} pathname={pathname}>
      <HomePage site={site} {...page} />
    </SiteShell>
  );
}
