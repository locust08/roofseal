import type { Site } from "../../content/types";
import { SiteShell } from "./site-shell";

/** The 404 page keeps the header and footer, so a visitor on a dead link can still find their way. */
export function NotFoundRoot({ site, pathname }: { site: Site; pathname: string }) {
  return (
    <SiteShell site={site} pathname={pathname}>
      <main className="wide" style={{ padding: "180px 0 120px", textAlign: "center" }}>
        <h1>Page not found</h1>
        <p><a href="/">Back to Home</a></p>
      </main>
    </SiteShell>
  );
}
