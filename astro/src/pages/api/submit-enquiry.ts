import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { getEmDashEntry } from "emdash";
import { enquiryClientAddress } from "../../lib/client-address";
import { ENQUIRY_CONSENT, type EnquiryInput, InvalidInput, readLimitedBody, requestHash, validateEnquiry } from "../../lib/enquiry";
import { type D1Database, ensureEnquiryTables, findByReference, insertEnquiry, limitKey, reserveSlot } from "../../lib/enquiry-store";
import { allowedOrigins } from "../../lib/public-origin";

export const prerender = false;

const reply = (status: number, body: object, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

/** The server's own title for each slug, only for products a visitor may see. */
async function publishedProducts(slugs: string[]) {
  const found = await Promise.all(slugs.map(async (slug) => {
    const { entry, error } = await getEmDashEntry("products", slug);
    if (error) throw error;
    const data = entry?.data as { status?: string; title?: unknown } | undefined;
    return data?.status === "published" && typeof data.title === "string" ? { title: data.title, slug } : null;
  }));
  return found.every((product) => product !== null) ? (found as { title: string; slug: string }[]) : null;
}

export const POST: APIRoute = async ({ request, url }) => {
  const vars = env as unknown as Record<string, string | undefined>;
  const db = (env as unknown as { DB: D1Database }).DB;
  try {
    // Neither Astro nor EmDash checks Origin for a JSON POST outside /_emdash.
    const origins = allowedOrigins(vars, url.origin, import.meta.env.DEV);
    if (!origins) return reply(503, { error: "Enquiries are temporarily unavailable. Please try again later." });
    const origin = request.headers.get("origin");
    if (!origin || !origins.includes(origin)) return reply(403, { error: "Please submit from the Roofseal website." });
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return reply(415, { error: "Expected a JSON submission." });
    await ensureEnquiryTables(db);
    const secret = vars.ENQUIRY_LIMIT_SECRET || vars.EMDASH_SITE_URL || "dev";
    const bucket = () => limitKey(enquiryClientAddress(request, vars), new Date(), secret);
    let input: EnquiryInput;
    try {
      input = validateEnquiry(await readLimitedBody(request));
    } catch (error) {
      // A malformed submission costs a slot, as on the current site; an oversized one does not get that far.
      if (error instanceof InvalidInput) await reserveSlot(db, bucket(), new Date());
      throw error;
    }
    const hash = requestHash(input);
    const repeated = (previous: { request_hash: string }) =>
      previous.request_hash === hash ? reply(200, { reference: input.reference }) : reply(409, { error: "This submission reference was already used. Start a new enquiry." });
    const previous = await findByReference(db, input.reference);
    if (previous) return repeated(previous);
    if (!(await reserveSlot(db, bucket(), new Date()))) return reply(429, { error: "Too many enquiries. Please try again in 15 minutes." }, { "Retry-After": "900" });
    const products = await publishedProducts(input.productSlugs);
    if (!products) return reply(400, { error: "A selected product is no longer available. Please update your quote list." });
    const outcome = await insertEnquiry(db, { ...input, requestHash: hash, consentText: ENQUIRY_CONSENT, products }, new Date());
    if (outcome === "exists") return repeated((await findByReference(db, input.reference))!);
    return reply(201, { reference: input.reference });
  } catch (error) {
    if (error instanceof RangeError) return reply(413, { error: "The enquiry is too large." });
    if (error instanceof InvalidInput) return reply(400, { error: "Please complete all required fields and check your contact details and consent." });
    // Request bodies and personal information are never logged.
    return reply(503, { error: "Your enquiry could not be saved. Please retry with the same form." });
  }
};

export const ALL: APIRoute = () => new Response(null, { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } });
