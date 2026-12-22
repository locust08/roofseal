import { text } from "./catalogue";
import defaults from "./contact-defaults.json";
import { loadEntry } from "./entry";

/** The copy of the Contact Us and Quote List pages, with the title and description of the one asked for. */
export async function loadEnquiryPage(kind: "contact" | "quote") {
  const { content, edit, panel } = await loadEntry("page_contact", "contact", defaults);
  const prefix = kind === "quote" ? "quote_" : "";
  return {
    content,
    edit,
    panel,
    seo: { title: text(content[`${prefix}seo_title` as keyof typeof content]), description: text(content[`${prefix}seo_description` as keyof typeof content]) },
  };
}
export type EnquiryPageView = Awaited<ReturnType<typeof loadEnquiryPage>>;
