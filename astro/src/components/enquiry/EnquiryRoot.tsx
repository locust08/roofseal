import type { EnquiryPageView } from "../../content/enquiry-page";
import type { Site } from "../../content/types";
import { SiteShell } from "../shared/site-shell";
import { EnquiryPage } from "./EnquiryPage";

export function EnquiryRoot({ site, pathname, kind, page }: { site: Site; pathname: string; kind: "contact" | "quote"; page: EnquiryPageView }) {
  return (
    <SiteShell site={site} pathname={pathname}>
      <EnquiryPage kind={kind} site={site} page={page} />
    </SiteShell>
  );
}
