import type { ProductCardView, ProductEdit, ProductView } from "../../content/catalogue";
import type { Site } from "../../content/types";
import { SiteShell } from "../shared/site-shell";
import { ProductPage } from "./ProductPage";

export function ProductRoot({ site, pathname, ...page }: { site: Site; pathname: string; product: ProductView; related: ProductCardView[]; edit: ProductEdit }) {
  return (
    <SiteShell site={site} pathname={pathname}>
      <ProductPage {...page} />
    </SiteShell>
  );
}
