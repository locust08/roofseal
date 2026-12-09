"use client";
import { BlurHeading } from "./BlurHeading";
import type { ReactNode } from "react";
import { asset } from "./assets";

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
        <img
          className="diagonal-button__tip-default"
          src={asset(
            corner === "white" ? "28318:4045" : "28318:4175",
            "imgGroup1171274885",
          )}
          alt=""
          width={10}
          height={50}
        />
        <img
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
