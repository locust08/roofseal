import { defineMiddleware } from "astro:middleware";
import { redirectPath, slugProblem } from "./lib/seo";

const MEDIA = "/_emdash/api/media/file/";

/** A content save with a slug unfit for an address. EmDash accepts any string, and its save hooks never see the slug. */
async function refusedSlug(request: Request): Promise<Response | null> {
  const body = (await request.clone().json().catch(() => null)) as { slug?: unknown } | null;
  const slug = body?.slug;
  const problem = typeof slug === "string" && slug ? slugProblem(slug) : null;
  return problem ? Response.json({ success: false, error: { code: "VALIDATION_ERROR", message: `Slug "${slug}": ${problem}` } }, { status: 400 }) : null;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname, search, protocol } = context.url;
  // Astro has already collapsed doubled slashes in context.url; the request line still has them.
  const asked = new URL(context.request.url).pathname;
  // One address per page: a trailing or doubled slash moves to it, keeping the query.
  const moved = ["GET", "HEAD"].includes(context.request.method) ? redirectPath(asked, search) : null;
  if (moved) return context.redirect(moved, 301);

  if (["POST", "PUT"].includes(context.request.method) && pathname.startsWith("/_emdash/api/content/")) {
    const refused = await refusedSlug(context.request);
    if (refused) return refused;
  }

  const response = await next();
  const headers = new Headers(response.headers);
  if (protocol === "https:") headers.set("strict-transport-security", "max-age=31536000");
  if (pathname.startsWith(MEDIA) && response.ok) {
    // A media file keeps its address for life: a replacement is a new file.
    headers.set("cache-control", "public, max-age=31536000, immutable");
    // EmDash sends PDFs as downloads. Catalogues open in the browser, as they do today.
    if (headers.get("content-type") === "application/pdf")
      headers.set("content-disposition", (headers.get("content-disposition") ?? "inline").replace(/^attachment/, "inline"));
  }
  return new Response(response.body, { status: response.status, headers });
});
