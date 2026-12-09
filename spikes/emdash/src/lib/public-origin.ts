// The origin a browser POST must come from. Null means "not configured": refuse the request.
export function publicOrigin(configured: string | undefined, requestOrigin: string, dev: boolean): string | null {
  if (configured) return new URL(configured).origin;
  return dev ? requestOrigin : null;
}
