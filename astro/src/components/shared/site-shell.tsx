import { createContext, Fragment, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { NavItem, Site } from "../../content/types";
import { parseQuoteItems, telHref, type QuoteItem } from "../../lib/links";
import { asset } from "./assets";
import { EnquiryContext } from "./enquiry-context";
import { PageFades } from "./PageFades";
import { Plain } from "./Text";
import { DiagonalButton, Icon } from "./ui";

export type EnquiryFields = { [K in "name" | "email" | "phone" | "company" | "message" | "enquiryType" | "state" | "projectType" | "projectLocation" | "estimatedRequirements"]?: string } & { consent?: boolean };
export type EnquiryDraft = { fields?: EnquiryFields; attempt?: { fingerprint: string; reference: string } };
type DraftKind = "contact" | "quote";
const DRAFT_KEY = "roofseal-enquiry-drafts";

type QuoteContextValue = {
  drafts: Record<DraftKind, EnquiryDraft>;
  setDraft: (kind: DraftKind, draft: EnquiryDraft) => void;
  items: QuoteItem[];
  addQuote: (product: QuoteItem) => void;
  notify: (text: string) => void;
  ready: boolean;
  removeQuote: (id: string) => void;
  clearQuote: () => void;
};
const QuoteContext = createContext<QuoteContextValue>({
  items: [], addQuote: () => {}, notify: () => {}, ready: false, removeQuote: () => {}, clearQuote: () => {}, drafts: { contact: {}, quote: {} }, setDraft: () => {},
});
export const useQuote = () => useContext(QuoteContext);

export function SiteShell({ site, pathname, children }: { site: Site; pathname: string; children?: ReactNode }) {
  const [items, setItems] = useState<QuoteItem[]>([]);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [drafts, setDrafts] = useState<Record<DraftKind, EnquiryDraft>>({ contact: {}, quote: {} });
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    let saved: QuoteItem[] = [];
    try { saved = parseQuoteItems(localStorage.getItem("roofseal-quote")); } catch {}
    let savedDrafts: Record<DraftKind, EnquiryDraft> | null = null;
    try {
      const parsed: unknown = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null");
      if (parsed && typeof parsed === "object") {
        const { contact, quote } = parsed as Record<DraftKind, unknown>;
        const draft = (value: unknown): EnquiryDraft => (value && typeof value === "object" && !Array.isArray(value) ? (value as EnquiryDraft) : {});
        savedDrafts = { contact: draft(contact), quote: draft(quote) };
      }
    } catch {}
    const frame = requestAnimationFrame(() => { setItems(saved); if (savedDrafts) setDrafts(savedDrafts); setReady(true); });
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => () => { if (noticeTimer.current) clearTimeout(noticeTimer.current); }, []);
  function openEnquiry() { window.location.assign("/contact-us"); }
  function persist(next: QuoteItem[]) {
    setItems(next);
    try { localStorage.setItem("roofseal-quote", JSON.stringify(next)); } catch {}
  }
  function notify(text: string) {
    setNotice(text);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(""), 5000);
  }
  function setDraft(kind: DraftKind, draft: EnquiryDraft) {
    setDrafts((previous) => {
      const next = { ...previous, [kind]: draft };
      try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }
  function addQuote(product: QuoteItem) {
    if (!items.some((item) => item.slug === product.slug)) {
      persist([...items, { id: product.id, title: product.title, slug: product.slug, image: product.image }]);
    }
    notify(`${product.title} added to your quote list.`);
  }
  return (
    <QuoteContext.Provider value={{ items, addQuote, notify, ready, removeQuote: (id) => persist(items.filter((item) => item.id !== id)), clearQuote: () => persist([]), drafts, setDraft }}>
      <EnquiryContext.Provider value={openEnquiry}>
      <Header primary={site.menus.primary} pathname={pathname} quoteCount={items.length} />
      <PageFades pathname={pathname}>{children}</PageFades>
      <Footer site={site} />
      <a
        className="whatsapp-float"
        href={`https://wa.me/${site.settings.whatsapp_number.replace(/\D/g, "")}`}
        target="_blank"
        rel="noreferrer"
        aria-label="Contact Roofseal on WhatsApp"
      >
        <Icon name="whatsapp" />
      </a>
      {notice && (
        <div role="status" className="toast">
          {notice}
          <button
            aria-label="Dismiss notification"
            onClick={() => setNotice("")}
          >
            <Icon name="close" />
          </button>
        </div>
      )}
      </EnquiryContext.Provider>
    </QuoteContext.Provider>
  );
}

// An item with grandchildren is the product mega menu, with children a dropdown, otherwise a link.
function Header({ primary, pathname, quoteCount }: { primary: NavItem[]; pathname: string; quoteCount: number }) {
  const [open, setOpen] = useState("");
  const [mobile, setMobile] = useState(false);
  const [division, setDivision] = useState(0);
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setOpen("");
      setMobile(false);
      if (window.matchMedia("(max-width: 1150px)").matches && headerRef.current?.contains(document.activeElement)) {
        headerRef.current.querySelector<HTMLButtonElement>(".mobile-toggle")?.focus();
      }
    }
    function outside(e: MouseEvent) {
      if (headerRef.current?.contains(e.target as Node)) return;
      setOpen("");
      setMobile(false);
    }
    document.addEventListener("keydown", escape);
    document.addEventListener("click", outside);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("click", outside);
    };
  }, []);
  function close() {
    setOpen("");
    setMobile(false);
  }
  const toggle = (key: string) => setOpen(open === key ? "" : key);
  const isMega = (item: NavItem) => item.children.some((child) => child.children.length > 0);
  const products = primary.find(isMega);
  const current = products?.children[division] ?? products?.children[0];
  const menuOpen = !!products && open === products.label;

  return (
    <header ref={headerRef} className={`site-header ${pathname === "/" ? "home-header" : ""}`}>
      <div className="header-inner wide">
        <a href="/" onClick={close} className="main-logo" aria-label="Roofseal Home">
          <img src={asset("28318:4175", "imgMainLogo")} alt="Roofseal — The Building Solution" />
        </a>
        <nav className={mobile ? "main-nav mobile-open" : "main-nav"} aria-label="Main navigation">
          {primary.map((item) => {
            const key = item.label;
            if (isMega(item)) {
              return (
                <Fragment key={key}>
                  <button className="desktop-products-trigger" onClick={() => toggle(key)} aria-expanded={open === key} aria-controls="desktop-product-menu">
                    {item.label} <Icon name="caret-down" />
                  </button>
                  <div className="mobile-products-nav">
                    <button onClick={() => toggle(key)} aria-expanded={open === key} aria-controls="mobile-product-menu">
                      {item.label} <Icon name="caret-down" />
                    </button>
                    {open === key && <nav id="mobile-product-menu" aria-label="Product divisions">
                      {item.children.map((group) => (
                        <div key={group.label}>
                          <a className="mobile-division-link" href={group.href} onClick={close}>{group.label}</a>
                          <ul>{group.children.map((child) => <li key={child.label}><a href={child.href} onClick={close}>{child.label}</a></li>)}</ul>
                        </div>
                      ))}
                    </nav>}
                  </div>
                </Fragment>
              );
            }
            if (item.children.length > 0) {
              const id = `${item.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-menu`;
              return (
                <div className="portfolio-nav" key={key}>
                  <button onClick={() => toggle(key)} aria-expanded={open === key} aria-controls={id}>{item.label} <Icon name="caret-down" /></button>
                  {open === key && <nav id={id} aria-label={`${item.label} sections`}>
                    {item.children.map((child) => <a key={child.label} href={child.href} onClick={close}>{child.label}</a>)}
                  </nav>}
                </div>
              );
            }
            return <a key={key} href={item.href} onClick={close}>{item.label}</a>;
          })}
        </nav>
        <DiagonalButton icon="shopping-cart" href="/quote-list" className="quote-button" ariaLabel="Quote List">
          Quote List
          {quoteCount > 0 && <span className="quote-count">{quoteCount}</span>}
        </DiagonalButton>
        <button
          className="mobile-toggle"
          aria-label={mobile ? "Close navigation" : "Open navigation"}
          aria-expanded={mobile}
          onClick={() => (mobile ? close() : setMobile(true))}
        >
          <Icon name={mobile ? "close" : "bars"} />
        </button>
      </div>
      {menuOpen && current && (
        <div className="mega-menu" id="desktop-product-menu">
          <div className="mega-divisions">
            {products.children.map((group, index) => (
              <a
                key={group.label}
                className={group === current ? "active" : ""}
                href={group.href}
                onMouseEnter={() => setDivision(index)}
                onFocus={() => setDivision(index)}
                onClick={close}
              >
                {group.label}{" "}
                <span className="mega-arrow">
                  <Icon name="arrow-right" />
                </span>
              </a>
            ))}
          </div>
          <div className="mega-categories">
            <a href={current.href} className="division-overview" onClick={close}>
              View {current.label} <Icon name="arrow-right" />
            </a>
            {current.children.map((child) => <a key={child.label} href={child.href} onClick={close}>{child.label}</a>)}
          </div>
        </div>
      )}
    </header>
  );
}

function Footer({ site }: { site: Site }) {
  const { notify } = useQuote();
  const { settings, edit, menus } = site;
  return (
    <footer className="site-footer">
      <div className="footer-inner wide">
        <div className="footer-top">
          <div>
            <a href="/" className="main-logo">
              <img src={asset("28318:4045", "imgMainLogo")} alt="Roofseal" />
            </a>
            <div className="social-links">
              <a aria-label="Roofseal Facebook" href={settings.facebook_url} target="_blank" rel="noreferrer">
                <Icon name="facebook" />
              </a>
              <a aria-label="Roofseal LinkedIn" href={settings.linkedin_url} target="_blank" rel="noreferrer">
                <Icon name="linkedin" />
              </a>
            </div>
          </div>
          <div className="newsletter">
            <Plain as="h3" value={settings.newsletter_title} edit={edit.newsletter_title} />
            <Plain value={settings.newsletter_text} edit={edit.newsletter_text} />
            <form
              onSubmit={(e) => {
                e.preventDefault();
                notify(
                  "Thank you. Newsletter signup is a local preview; your email has not been submitted.",
                );
                e.currentTarget.reset();
              }}
            >
              <label className="sr-only" htmlFor="newsletter-email">
                Email
              </label>
              <input
                id="newsletter-email"
                type="email"
                placeholder="EMAIL"
                required
              />
              <DiagonalButton type="submit" icon="envelope" corner="white">
                Submit
              </DiagonalButton>
            </form>
          </div>
        </div>
        <div className="footer-columns">
          {menus.footer.map((group) => (
            <div key={group.title}>
              <h3>{group.title}</h3>
              <ul>
                {group.items.map((item) => (
                  <li key={item.href + item.label}>
                    <a href={item.href}>{item.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="contact-details">
            <h3>Contact Details</h3>
            <p>
              <Icon name="map-marker-alt" />
              <span {...edit.address} style={{ whiteSpace: "pre-line" }}>{settings.address}</span>
            </p>
            <p>
              <Icon name="envelope" />
              <a href={`mailto:${settings.email}`} {...edit.email}>{settings.email}</a>
            </p>
            <p>
              <Icon name="phone" />
              <span>
                <a href={telHref(settings.phone_office)} {...edit.phone_office}>{settings.phone_office}</a>
                <br />
                <a href={telHref(settings.phone_mobile)} {...edit.phone_mobile}>{settings.phone_mobile}</a>
              </span>
            </p>
            <p>
              <Icon name="fax" />
              <span className="hours" {...edit.hours}>
                {settings.hours.map((row, index) => (
                  <span key={index}>
                    <strong>{row.label}</strong>
                    <br />
                    {row.time}
                  </span>
                ))}
              </span>
            </p>
          </div>
        </div>
        <div className="footer-credits">
          <div className="legal-links">
            {menus.legal.map((item, index) => (
              <Fragment key={item.href + item.label}>
                {index > 0 && <span />}
                <a href={item.href}>{item.label}</a>
              </Fragment>
            ))}
          </div>
          <div>
            <Plain value={settings.copyright} edit={edit.copyright} />
            <Plain className="attribution" value={settings.disclaimer} edit={edit.disclaimer} />
          </div>
        </div>
      </div>
    </footer>
  );
}
