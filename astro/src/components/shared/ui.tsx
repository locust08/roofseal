"use client";
import { BlurHeading } from "./BlurHeading";
import type { ReactNode } from "react";
import type { EditAttr } from "../../content/defaults";
import type { Site } from "../../content/types";
import { breadcrumbLd, jsonLd } from "../../lib/seo";
import { asset } from "./assets";
import { useEnquiry } from "./enquiry-context";
import { Heading, isEditing, Plain, Raw } from "./Text";
import { Img } from "./Img";

export function Icon({
  name,
  className = "",
}: {
  name: string;
  className?: string;
}) {
  const icons: Record<string, string> = {
    "arrow-right": "\uf061",
    "arrow-up": "\uf062",
    "arrow-left": "\uf060",
    "chevron-down": "\uf078",
    "chevron-left": "\uf053",
    "chevron-right": "\uf054",
    calendar: "\uf133",
    "caret-down": "\uf0d7",
    "shopping-cart": "\uf07a",
    comments: "\uf086",
    envelope: "\uf0e0",
    phone: "\uf095",
    "map-marker-alt": "\uf3c5",
    fax: "\uf1ac",
    download: "\uf019",
    close: "\uf00d",
    plus: "\uf067",
    minus: "\uf068",
    bars: "\uf0c9",
    circle: "\uf111",
    facebook: "\uf09a",
    linkedin: "\uf0e1",
    whatsapp: "\uf232",
  };
  return (
    <span
      aria-hidden="true"
      className={`${["facebook", "linkedin", "whatsapp"].includes(name) ? "icon-brand" : "icon-solid"} ${className}`}
    >
      {icons[name] || "\uf061"}
    </span>
  );
}

export function DiagonalButton({
  children,
  href,
  onClick,
  icon,
  variant = "red",
  className = "",
  type = "button",
  ariaLabel,
  corner = "black",
  disabled = false,
}: {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  icon?: string;
  variant?: "red" | "white";
  className?: string;
  type?: "button" | "submit";
  ariaLabel?: string;
  corner?: "black" | "white";
  disabled?: boolean;
}) {
  const content = (
    <>
      <span className="diagonal-button__body">
        {icon && <Icon name={icon} />}
        <span className="diagonal-button__label">{children}</span>
      </span>
      <span className="diagonal-button__tip" aria-hidden="true">
        <Img
          className="diagonal-button__tip-default"
          src={asset(
            corner === "white" ? "28318:4045" : "28318:4175",
            "imgGroup1171274885",
          )}
          alt=""
          width={10}
          height={50}
        />
        <Img
          className="diagonal-button__tip-hover"
          src={asset("28318:5199", "imgGroup1171274885")}
          alt=""
          width={10}
          height={50}
        />
      </span>
    </>
  );
  const cls = `diagonal-button ${variant} ${className}`;
  return href ? (
    <a href={href} className={cls} onClick={onClick} aria-label={ariaLabel}>
      {content}
    </a>
  ) : (
    <button
      type={type}
      disabled={disabled}
      className={cls}
      onClick={onClick}
      aria-label={ariaLabel}
    >
      {content}
    </button>
  );
}

export function ArrowLink({
  href,
  label = "View details",
}: {
  href: string;
  label?: string;
}) {
  return (
    <a className="arrow-circle" href={href} aria-label={label}>
      <Icon name="arrow-right" />
    </a>
  );
}

export function SectionTitle({
  children,
  description,
  className = "",
}: {
  children: ReactNode;
  description?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`section-title ${className}`}>
      <BlurHeading>{children}</BlurHeading>
      {description && <div className="description">{description}</div>}
    </div>
  );
}

export function Breadcrumbs({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav className="breadcrumbs wide" aria-label="Breadcrumb">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbLd(items)) }} />
      <a href="/">Home</a>
      {items.map((item, i) => (
        <span key={i}>
          <span className="crumb-divider">›</span>
          {item.href ? (
            <a href={item.href}>{item.label}</a>
          ) : (
            <span aria-current={i === items.length - 1 ? "page" : undefined}>
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function Banner({
  title,
  node,
  imageSrc,
  edit,
  headingLevel = "h1",
  variant,
}: {
  title: string;
  node: string;
  /** The two catalogue pages with a Back link, and their own banner styling. */
  variant?: "covering" | "system";
  /** Finished, already darkened artwork; without it the page keeps the stock photo and shade. */
  imageSrc?: string;
  edit?: EditAttr;
  headingLevel?: "h1" | "h2" | "p";
}) {
  return (
    <section className={`page-banner ${variant ? `${variant}-banner` : ""} ${imageSrc ? "supplied-banner" : ""}`}>
      <div className="banner-source">
        <Img priority className="banner-photo" src={imageSrc || asset(node, "imgSectionBackground")} alt="" />
        {variant === "covering" && !imageSrc && <Img className="banner-overlay" src={asset(node, "imgSectionBackground1")} alt="" />}
      </div>
      {!imageSrc && <div className="banner-shade" />}
      {variant && (
        <a className="banner-back wide" href={variant === "covering" ? "/metal-roofing-division" : "/roof-covering"}>
          <Icon name="chevron-left" /> Back
        </a>
      )}
      {edit && isEditing(edit)
        ? <Raw as={headingLevel} value={title} edit={edit} className="wide" />
        : headingLevel === "p"
          ? <p className="wide">{title}</p>
          : <BlurHeading as={headingLevel} className="wide">{title}</BlurHeading>}
      <div className="banner-cut" />
    </section>
  );
}

export function Cta({ site }: { site: Site }) {
  const openEnquiry = useEnquiry();
  const { settings, edit } = site;
  const a = (v: string) => asset("28397:5562", v);
  return (
    <section className="roof-cta">
      <Img className="cta-background" src={a("imgSectionBackground")} alt="" />
      <Img className="cta-top" src={a("imgSectionBackground1")} alt="" />
      <Img className="cta-bottom" src={a("imgSectionBackground2")} alt="" />
      <div className="cta-copy">
        <Heading value={settings.cta_title} edit={edit.cta_title} />
        <Plain value={settings.cta_text} edit={edit.cta_text} />
        <DiagonalButton onClick={openEnquiry} icon="comments">
          <Plain as="span" value={settings.cta_button} edit={edit.cta_button} />
        </DiagonalButton>
      </div>
      <div className="cta-decor top">
        <Img src={a("imgGroup1171274889")} alt="" />
        <Img src={a("imgGroup1171274887")} alt="" />
      </div>
      <div className="cta-decor bottom">
        <Img src={a("imgGroup1171274887")} alt="" />
        <Img src={a("imgGroup1171274886")} alt="" />
      </div>
    </section>
  );
}

export function CategoryCard({
  image,
  title,
  href,
}: {
  image: string;
  title: string;
  href: string;
}) {
  return (
    <a href={href} className="category-card">
      {image && <Img sizes="(max-width: 700px) 100vw, 33vw" src={image} alt={title} />}
      <h3>{title}</h3>
      <span className="arrow-circle">
        <Icon name="arrow-right" />
      </span>
    </a>
  );
}
