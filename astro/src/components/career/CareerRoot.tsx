import type { BannerView } from "../../content/banners";
import type { CareerPageView, CareerPosition } from "../../content/careers";
import type { Site } from "../../content/types";
import { SiteShell } from "../shared/site-shell";
import { CareerPage } from "./CareerPage";

export function CareerRoot({ site, pathname, positions, banner, page }: { site: Site; pathname: string; positions: CareerPosition[]; banner: BannerView; page: CareerPageView }) {
  return (
    <SiteShell site={site} pathname={pathname}>
      <CareerPage site={site} positions={positions} banner={banner} page={page} />
    </SiteShell>
  );
}
