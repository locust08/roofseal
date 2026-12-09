/** The origin a browser POST must come from. Null means "not configured": refuse the request. */
export function publicOrigin(configured: string | undefined, requestOrigin: string, dev: boolean): string | null {
  if (configured) return new URL(configured).origin;
  return dev ? requestOrigin : null;
}

/** The public origin plus any extra origins allowed for enquiries; null when the public origin is not configured. */
export function allowedOrigins(env: Record<string, string | undefined>, requestOrigin: string, dev: boolean): string[] | null {
  let main: string | null;
  try { main = publicOrigin(env.EMDASH_SITE_URL, requestOrigin, dev); } catch { return null; }
  if (!main) return null;
  const extra = (env.ENQUIRY_ALLOWED_ORIGINS || "").split(",").map((value) => value.trim()).filter(Boolean);
  return [main, ...extra];
}
