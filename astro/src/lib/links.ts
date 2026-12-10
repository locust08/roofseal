export type QuoteItem = { id: string; title: string; slug: string; image: string };

/** Items are the same product when their slug is: the current site saved numeric ids, this one saves entry ids. */
export function parseQuoteItems(value: string | null): QuoteItem[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => !!item && typeof item === "object" && (typeof item.id === "string" || typeof item.id === "number") && typeof item.title === "string" && typeof item.slug === "string" && /^[a-z0-9-]+$/.test(item.slug) && typeof item.image === "string" && /^(?:$|\/(?:_emdash\/api\/media\/file|api\/media\/file|sites\/roofseal)\/)/.test(item.image))
      .map((item): QuoteItem => ({ id: String(item.id), title: item.title, slug: item.slug, image: item.image }))
      .filter((item, index, all) => all.findIndex((other) => other.slug === item.slug) === index)
      .slice(0, 100);
  } catch {
    return [];
  }
}

/** The displayed Malaysian number as a dialable `tel:` link. */
export const telHref = (shown: string) => `tel:${shown.replace(/\+?\(60\)/, "+60").replace(/[^\d+]/g, "")}`;
