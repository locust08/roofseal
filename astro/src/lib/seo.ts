// Search and social metadata. Pure functions: unit tested, and shared by pages, the sitemap and the plugin.

export const BRAND = "Roofseal";

/** The site name is added once: not when the title already names the brand. */
export const metaTitle = (title: string) => (title.includes(BRAND) ? title : `${title} | ${BRAND}`);

/** Existing page text as a description: one line, cut at a word. Undefined when there is no text. */
export function summarize(value: string | null | undefined, max = 160): string | undefined {
  const text = (value ?? "").replace(/\s+/g, " ").trim();
  if (text.length <= max) return text || undefined;
  return `${text.slice(0, text.lastIndexOf(" ", max - 1)).replace(/[\s,.;:]+$/, "")}…`;
}

/** The line every page had before it had one of its own. It counts as no description. */
export const DEFAULT_DESCRIPTION = "Metal roofing, doors and frames manufacturer in Malaysia.";

/** What an editor wrote, as written; otherwise the first of the page's own texts, shortened. */
export function describe(written: string | null | undefined, ...fallbacks: (string | null | undefined)[]): string {
  if (written?.trim() && written.trim() !== DEFAULT_DESCRIPTION) return written.trim();
  for (const text of fallbacks) {
    const summary = summarize(text?.replace(/\*/g, ""));
    if (summary) return summary;
  }
  return DEFAULT_DESCRIPTION;
}

/** The SEO panel of a CMS entry. */
export type PanelSeo = { title?: string | null; description?: string | null; image?: string | null; canonical?: string | null; noIndex?: boolean };

const cleanPath = (pathname: string) => pathname.replace(/\/{2,}/g, "/").replace(/(.)\/$/, "$1");

/** `override` is the editor's canonical: a path on this site, or a full address. */
export function canonicalUrl(origin: string, pathname: string, override?: string | null): string {
  return new URL(override || cleanPath(pathname), origin).href;
}

/** Where a doubled or trailing slash should move to, or null when the address is already the one. */
export function redirectPath(pathname: string, search: string): string | null {
  const clean = cleanPath(pathname);
  if (clean === pathname || /^\/(_emdash|_image|_astro)(\/|$)/.test(clean)) return null;
  return clean + search;
}

/** JSON for a script element: `<` is escaped, so text can never close the element. */
export const jsonLd = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

/** Addresses stay as written: a reader resolves them against the page. */
export function breadcrumbLd(items: { label: string; href?: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ label: "Home", href: "/" }, ...items].map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      ...(item.href ? { item: item.href } : {}),
    })),
  };
}

const telephone = (shown: string) => shown.replace(/\+?\(6\)0?/, "+60").replace(/\+?\(60\)/, "+60").trim();

export function organizationLd(origin: string, settings: { email?: string; phone_office?: string; facebook_url?: string; linkedin_url?: string }) {
  const sameAs = [settings.facebook_url, settings.linkedin_url].filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${origin}/#organization`,
    name: BRAND,
    url: `${origin}/`,
    logo: `${origin}/sites/roofseal/bugherd/logo-dark.png`,
    ...(settings.email ? { email: settings.email } : {}),
    ...(settings.phone_office ? { telephone: telephone(settings.phone_office) } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

/** Why a slug is unfit for an address, or null when it is fine. */
export const slugProblem = (slug: string) =>
  /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ? null : "Use lowercase letters and numbers, with single hyphens between words.";

const absolute = (origin: string, src: string) => new URL(src, origin).href;

export const websiteLd = (origin: string) => ({ "@context": "https://schema.org", "@type": "WebSite", "@id": `${origin}/#website`, name: BRAND, url: `${origin}/`, publisher: { "@id": `${origin}/#organization` } });

/** One per real location on the contact page, with what that page shows. */
export const localBusinessLd = (origin: string, locations: { name: string; address: string; phones: string; latitude: string; longitude: string; email: string }[]) =>
  locations.map((place) => ({
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: `${BRAND} ${place.name}`,
    parentOrganization: { "@id": `${origin}/#organization` },
    url: `${origin}/contact-us`,
    image: `${origin}/sites/roofseal/bugherd/logo-dark.png`,
    address: place.address.replace(/\s+/g, " ").replace(/,(?=\S)/g, ", ").trim(),
    telephone: telephone(place.phones.split("\n")[0].replace(/\(.[^()]*\)\s*$/, "")),
    email: place.email,
    geo: { "@type": "GeoCoordinates", latitude: place.latitude, longitude: place.longitude },
  }));

/** No price, stock or rating: the site shows none. */
export const productLd = (origin: string, url: string, product: { title: string; sku: string; description: string; category: string; images: string[] }) => ({
  "@context": "https://schema.org",
  "@type": "Product",
  name: product.title,
  url,
  brand: { "@type": "Brand", name: BRAND },
  category: product.category,
  ...(product.sku ? { sku: product.sku } : {}),
  ...(product.description ? { description: summarize(product.description, 500) } : {}),
  ...(product.images.length ? { image: product.images.map((src) => absolute(origin, src)) } : {}),
});

const day = (value: string | undefined) => (/^\d{4}-\d{2}-\d{2}$/.test(value ?? "") ? value : null);

/** Author and dates only as an editor wrote them: migrated publish dates are not the writing dates. */
export const blogPostingLd = (origin: string, url: string, post: { title: string; excerpt: string; cover: string; author?: string; publishedOn?: string; updatedOn?: string }) => ({
  ...(post.author ? { author: { "@type": "Person", name: post.author } } : {}),
  ...(day(post.publishedOn) ? { datePublished: post.publishedOn } : {}),
  ...(day(post.updatedOn) ? { dateModified: post.updatedOn } : {}),
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  headline: post.title,
  url,
  mainEntityOfPage: url,
  publisher: { "@id": `${origin}/#organization` },
  ...(post.excerpt ? { description: summarize(post.excerpt, 300) } : {}),
  ...(post.cover ? { image: absolute(origin, post.cover) } : {}),
});

/** A Google Tag Manager container ID, or null: the value is written into a script. */
export const gtmId = (value: string | undefined) => (/^GTM-[A-Z0-9]+$/.test(value ?? "") ? value! : null);
