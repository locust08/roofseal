import type { Site } from "../../content/types";
import { SiteShell } from "../shared/site-shell";
import { BlogArticle, type DetailProps } from "./BlogArticle";
import { BlogListing, type BlogListingProps } from "./BlogListing";
import { ResourceDetailPage } from "./ResourceDetailPage";
import { ResourceListing, type ResourceListingProps } from "./ResourceListing";

type Page =
  | ({ page: "listing" } & ResourceListingProps)
  | ({ page: "blog" } & BlogListingProps)
  | ({ page: "post" } & DetailProps)
  | ({ page: "detail" } & DetailProps);

export function ResourceRoot({ site, pathname, ...props }: { site: Site; pathname: string } & Page) {
  return (
    <SiteShell site={site} pathname={pathname}>
      {props.page === "listing" ? <ResourceListing site={site} {...props} />
        : props.page === "blog" ? <BlogListing site={site} {...props} />
        : props.page === "post" ? <BlogArticle site={site} {...props} />
        : <ResourceDetailPage site={site} {...props} />}
    </SiteShell>
  );
}
