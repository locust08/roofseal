// Kept apart from enquiry.ts, which uses node:crypto, so the form in the browser can import these.
export const ENQUIRY_CONSENT = "I agree to Roofseal collecting and using my information to respond to this enquiry.";
export const ENQUIRY_TYPES = ["General Enquiry", "Product Enquiry", "Partnership / Business Enquiry", "Other"] as const;
export const PROJECT_TYPES = ["Residential", "Commercial", "Industrial", "Government", "Other"] as const;
