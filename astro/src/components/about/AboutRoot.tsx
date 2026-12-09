import type { AboutContent } from "../../content/about";
import type { Site } from "../../content/types";
import { SiteShell } from "../shared/site-shell";
import { AboutPage } from "./AboutPage";

// One React root per page: header, page and footer share the quote list and notifications.
export function AboutRoot({ site, content, pathname }: { site: Site; content: AboutContent; pathname: string }) {
  return (
    <SiteShell site={site} pathname={pathname}>
      <AboutPage content={content} site={site} />
    </SiteShell>
  );
}
