import { useEffect, useRef, useState, type FormEvent } from "react";
import { ENQUIRY_CONSENT, ENQUIRY_TYPES, PROJECT_TYPES } from "../../lib/enquiry-options";
import type { EnquiryDraft, EnquiryFields } from "../shared/site-shell";
import { DiagonalButton } from "../shared/ui";

const textFields = ["name", "email", "phone", "company", "message", "enquiryType", "state", "projectType", "projectLocation", "estimatedRequirements"] as const;

type Props = {
  kind: "contact" | "quote";
  productSlugs?: string[];
  onSuccess: (reference: string) => void;
  onPendingChange: (pending: boolean) => void;
  draft: EnquiryDraft;
  onDraftChange: (draft: EnquiryDraft) => void;
};

export function EnquiryForm({ kind, productSlugs = [], onSuccess, onPendingChange, draft, onDraftChange }: Props) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);
  const fields: EnquiryFields | undefined = draft.fields;
  useEffect(() => {
    if (error && !pending) errorRef.current?.focus();
  }, [error, pending]);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  function remember(form: HTMLFormElement) {
    const values = new FormData(form);
    const typed: EnquiryFields = Object.fromEntries(textFields.map((key) => [key, String(values.get(key) || "")]));
    onDraftChange({ ...draft, fields: { ...typed, consent: values.get("consent") === "on" } });
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const body = { kind, productSlugs, ...Object.fromEntries(textFields.map((key) => [key, data.get(key) || ""])), consent: data.get("consent") === "on", website: data.get("website") };
    // The same unchanged form retries with the same reference, so a lost reply never saves it twice.
    const fingerprint = JSON.stringify(body);
    const attempt = draft.attempt?.fingerprint === fingerprint ? draft.attempt : { fingerprint, reference: crypto.randomUUID() };
    onDraftChange({ ...draft, attempt });
    setPending(true);
    onPendingChange(true);
    setError("");
    try {
      const response = await fetch("/api/submit-enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, reference: attempt.reference }), signal: AbortSignal.timeout(30000) });
      const result = await response.json();
      if (!mounted.current) return;
      if (!response.ok) { setError(result.error || "Your enquiry could not be saved. Please try again."); return; }
      // The lead event, for a tag manager when one is configured. It carries no personal details.
      (window as unknown as { dataLayer?: object[] }).dataLayer?.push({ event: "generate_lead", form: kind });
      onSuccess(result.reference);
    } catch {
      if (mounted.current) setError("We could not confirm your submission. Please retry this form; the same enquiry will not be duplicated.");
    } finally { if (mounted.current) setPending(false); onPendingChange(false); }
  }
  return <form className="enquiry-form" onSubmit={submit} onChange={(event) => remember(event.currentTarget)} aria-busy={pending}>
    <fieldset disabled={pending}>
      <legend className="sr-only">Your contact details</legend>
      <div className="enquiry-fields">
        <label>Full Name *<input name="name" defaultValue={fields?.name} autoComplete="name" required minLength={2} maxLength={100} /></label>
        <label>Company Name *<input name="company" defaultValue={fields?.company} autoComplete="organization" required maxLength={160} /></label>
        <label>Email Address *<input name="email" defaultValue={fields?.email} type="email" autoComplete="email" required maxLength={254} /></label>
        <label>Contact Number *<input name="phone" defaultValue={fields?.phone} type="tel" autoComplete="tel" required minLength={5} maxLength={40} /></label>
        {kind === "contact" ? <label className="enquiry-full">Enquiry Type *<select name="enquiryType" defaultValue={fields?.enquiryType || ""} required><option value="" disabled>Select enquiry type</option>{ENQUIRY_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label> : <>
          <label>State / Location *<input name="state" autoComplete="address-level1" defaultValue={fields?.state} required maxLength={160} /></label>
          <label>Project Type *<select name="projectType" defaultValue={fields?.projectType || ""} required><option value="" disabled>Select project type</option>{PROJECT_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
          <label>Project Location <span>(optional)</span><input name="projectLocation" defaultValue={fields?.projectLocation} maxLength={300} /></label>
          <label>Estimated Quantity / Requirements <span>(optional)</span><input name="estimatedRequirements" defaultValue={fields?.estimatedRequirements} maxLength={1000} /></label>
        </>}
        <label className="enquiry-full">Message / Enquiry Details *<textarea name="message" defaultValue={fields?.message} placeholder="Tell us about your project or product requirements" required minLength={5} maxLength={5000} rows={5} /></label>
      </div>
      <label className="enquiry-honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      <label className="enquiry-consent"><input name="consent" type="checkbox" defaultChecked={fields?.consent} required /><span>{ENQUIRY_CONSENT}</span></label>
      {error && <p role="alert" className="enquiry-error" tabIndex={-1} ref={errorRef}>{error}</p>}
      <DiagonalButton type="submit" disabled={pending}>{pending ? "Submitting…" : kind === "quote" ? "Request a quotation" : "Send enquiry"}</DiagonalButton>
    </fieldset>
  </form>;
}
