import { text } from "./catalogue";
import { loadEntry } from "./entry";
import { paragraphs } from "./format";
import privacyDefaults from "./privacy-defaults.json";
import termsDefaults from "./terms-defaults.json";

export type LegalDocument = "privacy" | "terms";
const sources = { privacy: { collection: "page_privacy", defaults: privacyDefaults }, terms: { collection: "page_terms", defaults: termsDefaults } } as const;

/** One draft legal page: its text, with each section's paragraphs split at blank lines. */
export async function loadLegal(document: LegalDocument) {
  const { collection, defaults } = sources[document];
  const { content, edit, panel } = await loadEntry(collection, document, defaults);
  const sections = (content.sections as Array<Record<string, unknown>>).map((row) => ({ title: text(row.title), paragraphs: paragraphs(text(row.paragraphs)) }));
  return { content: { ...content, sections }, edit, panel };
}
export type LegalView = Awaited<ReturnType<typeof loadLegal>>;
