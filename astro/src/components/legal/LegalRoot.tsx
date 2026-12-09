import type { LegalDocument, LegalView } from "../../content/legal";
import type { Site } from "../../content/types";
import { SiteShell } from "../shared/site-shell";
import { LegalPage } from "./LegalPage";

export function LegalRoot({ site, pathname, document, page }: { site: Site; pathname: string; document: LegalDocument; page: LegalView }) {
  return (
    <SiteShell site={site} pathname={pathname}>
      <LegalPage site={site} document={document} page={page} />
    </SiteShell>
  );
}
