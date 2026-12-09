export type EditAttr = { "data-emdash-ref"?: string };

const isEmpty = (value: unknown) =>
  value === null || value === undefined ||
  (typeof value === "string" && !value.trim()) ||
  (Array.isArray(value) && value.length === 0);

/** EmDash returns null for empty fields: every empty value takes the bundled one. */
export function withDefaults<T extends Record<string, unknown>>(
  data: Record<string, unknown> | null | undefined,
  defaults: T,
): T {
  return Object.fromEntries(
    Object.entries(defaults).map(([key, fallback]) => [key, isEmpty(data?.[key]) ? fallback : data?.[key]]),
  ) as T;
}

export function mediaSrc(value: unknown, fallback: string): string {
  if (!value || typeof value !== "object") return fallback;
  const media = value as { id?: string; src?: string; provider?: string; meta?: { storageKey?: string } };
  if (media.provider === "external" && media.src) return media.src;
  const key = media.meta?.storageKey ?? media.id;
  return key ? `/_emdash/api/media/file/${key}` : fallback;
}
