import { createHash } from "node:crypto";

export const ENQUIRY_CONSENT = "I agree to Roofseal collecting and using my information to respond to this enquiry.";
export const ENQUIRY_TYPES = ["General Enquiry", "Product Enquiry", "Partnership / Business Enquiry", "Other"] as const;
export const PROJECT_TYPES = ["Residential", "Commercial", "Industrial", "Government", "Other"] as const;

export type EnquiryInput = {
  reference: string;
  kind: "contact" | "quote";
  name: string;
  email: string;
  phone: string;
  company: string;
  message: string;
  productSlugs: string[];
  enquiryType: string;
  state: string;
  projectType: string;
  projectLocation: string;
  estimatedRequirements: string;
};

export class InvalidInput extends Error {}

const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

/** Throws InvalidInput unless the body is a complete, well-formed enquiry; returns the trimmed, normalised values. */
export function validateEnquiry(data: unknown): EnquiryInput {
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new InvalidInput();
  const value = data as Record<string, unknown>;
  const text = (key: string, max: number, min = 0) => {
    const field = value[key] ?? "";
    if (typeof field !== "string" || field.trim().length < min || field.length > max || CONTROL.test(field)) throw new InvalidInput();
    return field.trim();
  };
  const reference = text("reference", 36, 36).toLowerCase();
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(reference)) throw new InvalidInput();
  if (!["contact", "quote"].includes(String(value.kind)) || value.consent !== true || text("website", 200)) throw new InvalidInput();
  const kind = value.kind as EnquiryInput["kind"];
  const email = text("email", 254, 3).toLowerCase();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) throw new InvalidInput();
  const phone = text("phone", 40, 5);
  if (!/^[+\d ()\-.]{5,40}$/.test(phone) || phone.replace(/\D/g, "").length < 5) throw new InvalidInput();
  const slugs = value.productSlugs ?? [];
  if (!Array.isArray(slugs) || slugs.length > 25 || slugs.some((slug) => typeof slug !== "string" || !/^[a-z0-9-]{1,120}$/.test(slug))) throw new InvalidInput();
  const productSlugs = [...new Set<string>(slugs as string[])].sort();
  if ((kind === "quote" && !productSlugs.length) || (kind === "contact" && productSlugs.length)) throw new InvalidInput();
  const enquiryType = kind === "contact" ? text("enquiryType", 80, 1) : "";
  const projectType = kind === "quote" ? text("projectType", 40, 1) : "";
  if (enquiryType && !ENQUIRY_TYPES.some((type) => type === enquiryType)) throw new InvalidInput();
  if (projectType && !PROJECT_TYPES.some((type) => type === projectType)) throw new InvalidInput();
  return {
    reference, kind, name: text("name", 100, 2), email, phone, company: text("company", 160, 1), message: text("message", 5000, 5), productSlugs,
    enquiryType, projectType,
    state: kind === "quote" ? text("state", 160, 1) : "",
    projectLocation: kind === "quote" ? text("projectLocation", 300) : "",
    estimatedRequirements: kind === "quote" ? text("estimatedRequirements", 1000) : "",
  };
}

/** The JSON body, read in pieces so an oversized one is refused without being held whole. */
export async function readLimitedBody(request: Request, max = 16384): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new InvalidInput();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw new RangeError("body too large");
    }
    parts.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) { bytes.set(part, offset); offset += part.byteLength; }
  try { return JSON.parse(new TextDecoder().decode(bytes)); }
  catch { throw new InvalidInput(); }
}

export const requestHash = (input: EnquiryInput) => createHash("sha256").update(JSON.stringify(input)).digest("hex");
