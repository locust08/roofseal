import { useEffect, useRef, useState } from "react";
import type { EnquiryPageView } from "../../content/enquiry-page";
import type { Site } from "../../content/types";
import { telHref } from "../../lib/links";
import { BlurHeading } from "../shared/BlurHeading";
import { useQuote } from "../shared/site-shell";
import { Heading, Plain } from "../shared/Text";
import { Banner, Breadcrumbs, DiagonalButton, Icon } from "../shared/ui";
import { EnquiryForm } from "./EnquiryForm";
import styles from "./enquiry.module.css";
import { Img } from "../shared/Img";

const lines = (value: string) => value.split("\n").filter((line) => line.trim());

function ContactDetails({ site, page }: { site: Site; page: EnquiryPageView }) {
  const { settings, edit } = site;
  const { content } = page;
  return <div className={styles.details}>
    <Heading value={content.details_heading} edit={page.edit.details_heading} />
    <div className={styles.companies} {...page.edit.group_companies}>{lines(content.group_companies).map((company) => <h3 key={company}>{company}</h3>)}</div>
    <div {...page.edit.locations}>
      {content.locations.map((place) => <section key={place.name} className={styles.location}>
        <h4>{place.name}</h4>
        <p><Icon name="map-marker-alt" /><span>
          <span style={{ whiteSpace: "pre-line" }}>{place.address}</span>
          <span className={styles.gps}>GPS Coordinates: Latitude {place.latitude}, Longitude {place.longitude}</span>
          <a className={styles.waze} href={place.waze_url} target="_blank" rel="noreferrer">Open in Waze <Icon name="arrow-right" /></a>
        </span></p>
        <p><Icon name="phone" /><span>{lines(place.phones).map((phone) => <a key={phone} className={styles.line} href={telHref(phone)}>{phone}</a>)}</span></p>
        <p><Icon name="envelope" /><a href={`mailto:${place.email}`}>{place.email}</a></p>
      </section>)}
    </div>
    <Plain as="h3" value={content.hours_heading} edit={page.edit.hours_heading} />
    <dl {...edit.hours}>{settings.hours.map((row, index) => <div key={index}><dt>{row.label}</dt>{row.time && <dd>{row.time.replace(" - ", " – ")}</dd>}</div>)}</dl>
  </div>;
}

export function EnquiryPage({ kind, site, page }: { kind: "contact" | "quote"; site: Site; page: EnquiryPageView }) {
  const { items, ready, removeQuote, clearQuote, drafts, setDraft } = useQuote();
  const [pending, setPending] = useState(false);
  const [reference, setReference] = useState("");
  const successRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (reference) successRef.current?.focus(); }, [reference]);
  const isQuote = kind === "quote";
  const { content, edit } = page;
  const title = isQuote ? page.seo.title : content.banner_title;
  const label = isQuote ? "quotation request" : "enquiry";
  return <main>
    <Breadcrumbs items={[{ label: title }]} />
    {!isQuote && <Banner title={content.banner_title} node="28352:1837" imageSrc="/sites/roofseal/banners/dekstop-banner-contact-us.webp" edit={edit.banner_title} />}
    <section className={`${styles.intro} wide`}>
      <Plain value={isQuote ? content.quote_eyebrow : content.contact_eyebrow} edit={isQuote ? edit.quote_eyebrow : edit.contact_eyebrow} className={styles.eyebrow} />
      <Heading as={isQuote ? "h1" : "h2"} value={isQuote ? content.quote_heading : content.contact_heading} edit={isQuote ? edit.quote_heading : edit.contact_heading} />
      <Plain value={isQuote ? content.quote_intro : content.contact_intro} edit={isQuote ? edit.quote_intro : edit.contact_intro} />
    </section>
    <section className={`${styles.layout} wide`} aria-label={title}>
      <aside className={styles.sidebar}>
        {isQuote ? <>
          <Heading value={content.quote_products_title} edit={edit.quote_products_title} />
          {!ready ? <p role="status">Loading your quote list…</p> : items.length ? <>
            <p>{items.length} {items.length === 1 ? "product" : "products"} in your quote list.</p>
            <ul className={styles.products}>{items.map((item) => <li key={item.slug}>
              <a href={`/products/${encodeURIComponent(item.slug)}`} tabIndex={pending ? -1 : undefined}>{item.image && <Img src={item.image} alt="" />}<span>{item.title}</span></a>
              <button type="button" disabled={pending} aria-label={`Remove ${item.title}`} onClick={() => removeQuote(item.id)}>Remove <Icon name="close" /></button>
            </li>)}</ul>
          </> : <Plain value={content.quote_empty_text} edit={edit.quote_empty_text} />}
          <DiagonalButton href="/metal-roof-system" variant="white">Browse Products</DiagonalButton>
          <div className={styles.assistance}><Plain as="h3" value={content.quote_help_heading} edit={edit.quote_help_heading} /><a href={`mailto:${site.settings.email}`}>{site.settings.email}</a><a href={telHref(site.settings.phone_office)}>{site.settings.phone_office}</a></div>
        </> : <ContactDetails site={site} page={page} />}
      </aside>
      <div className={`${styles.formCard} ${isQuote ? "" : styles.formSticky}`}>
        {reference ? <div role="status" tabIndex={-1} ref={successRef} className="enquiry-success">
          <Heading value={content.success_title} edit={edit.success_title} />
          <Plain value={isQuote ? content.quote_success_text : content.contact_success_text} edit={isQuote ? edit.quote_success_text : edit.contact_success_text} />
          <p>Reference: <strong>{reference}</strong></p>
          <button className={styles.again} onClick={() => setReference("")}>Start a new {label}</button>
        </div> : <>
          <Heading value={isQuote ? content.quote_form_title : content.contact_form_title} edit={isQuote ? edit.quote_form_title : edit.contact_form_title} />
          <p className={styles.required}>Fields marked * are required.</p>
          {isQuote && (!ready || !items.length)
            ? ready ? <Plain value={content.quote_form_blocked_text} edit={edit.quote_form_blocked_text} /> : <p>Loading your selected products…</p>
            : <EnquiryForm key={ready ? "saved" : "server"} kind={kind} productSlugs={isQuote ? items.map((item) => item.slug) : []} draft={drafts[kind]} onDraftChange={(draft) => setDraft(kind, draft)} onPendingChange={setPending}
                onSuccess={(saved) => { setDraft(kind, {}); if (isQuote) clearQuote(); setReference(saved); }} />}
        </>}
      </div>
    </section>
    {!isQuote && <section className={styles.map} aria-label="Find Roofseal">
      {content.locations.map((place) => {
        const at = `${place.latitude},${place.longitude}`;
        return <div key={place.name}>
          <h2>{place.name}</h2>
          <iframe title={`${place.name} on Google Maps`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://maps.google.com/maps?q=${at}&output=embed`} />
          <a href={`https://www.google.com/maps/search/?api=1&query=${at}`} target="_blank" rel="noreferrer"><Plain as="span" value={content.map_label} edit={edit.map_label} /> <Icon name="arrow-right" /></a>
        </div>;
      })}
    </section>}
  </main>;
}
