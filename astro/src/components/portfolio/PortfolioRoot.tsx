import type { BannerView } from "../../content/banners";
import type { PortfolioDivision } from "../../content/projects";
import type { Site } from "../../content/types";
import { SiteShell } from "../shared/site-shell";
import { PortfolioPage } from "./PortfolioPage";

export type PortfolioProps = { division: PortfolioDivision; divisions: Array<{ slug: string; title: string }>; banner: BannerView; bannerImage: string; heading: string; intro: string; title: string };

export function PortfolioRoot({ site, pathname, ...page }: PortfolioProps & { site: Site; pathname: string }) {
  return (
    <SiteShell site={site} pathname={pathname}>
      <PortfolioPage site={site} {...page} />
    </SiteShell>
  );
}
