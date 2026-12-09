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

/** `value` is an EmDash image, or a bundled path coming from the defaults. */
export function mediaSrc(value: unknown, fallback: string): string {
  if (typeof value === "string" && value.startsWith("/")) return value;
  if (!value || typeof value !== "object") return fallback;
  const media = value as { id?: string; src?: string; provider?: string; meta?: { storageKey?: string } };
  if (media.provider === "external" && media.src) return media.src;
  const key = media.meta?.storageKey ?? media.id;
  return key ? `/_emdash/api/media/file/${key}` : fallback;
}

export function mediaAlt(value: unknown, fallback: string): string {
  return (value as { alt?: string } | null | undefined)?.alt || fallback;
}

/** A list with a fixed design: row by row, an editor's row wins and a missing one takes the bundled row; extra rows are ignored. */
export function fixedRows<T extends Record<string, unknown>>(rows: unknown, fallback: T[]): T[] {
  const given = Array.isArray(rows) ? (rows as Array<Partial<T> | null>) : [];
  return fallback.map((bundled, index) => ({ ...bundled, ...Object.fromEntries(Object.entries(given[index] ?? {}).filter(([, value]) => !isEmpty(value))) }));
}
