import { env } from "cloudflare:workers";
import { publicOrigin } from "./public-origin";

const refuse = (status: number, text: string) => new Response(text, { status, headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" } });

/** Outside /_emdash EmDash only looks the user up, so every protected page checks the role itself. Admin is role 50. */
export function requireAdmin(locals: { user?: { role?: number } | null }): Response | null {
  const role = locals.user?.role;
  return typeof role === "number" && role >= 50 ? null : refuse(403, "Forbidden");
}

/** A POST must come from this site: Astro's own origin check is off for the whole EmDash app. */
export function requireSameOrigin(request: Request, url: URL): Response | null {
  let expected: string | null;
  try { expected = publicOrigin((env as Record<string, string | undefined>).EMDASH_SITE_URL, url.origin, import.meta.env.DEV); }
  catch { expected = null; }
  if (!expected) return refuse(503, "Not configured");
  return request.headers.get("origin") === expected ? null : refuse(403, "Forbidden");
}
