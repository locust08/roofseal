import { useState, useSyncExternalStore, type CSSProperties } from "react";
import type { AboutContent } from "../../content/about";
import type { EditAttr } from "../../content/defaults";
import type { Site } from "../../content/types";
import { asset } from "../shared/assets";
import { BlurHeading } from "../shared/BlurHeading";
import { Copy, Heading, Plain } from "../shared/Text";
import { Breadcrumbs, Icon } from "../shared/ui";
import styles from "./about.module.css";

const a = (node: string, name: string) => asset(`28318:${node}`, name);
// Icons and the stagger order are part of the design, not content.
const valueIcons = ["imgColor4", "imgColor5", "imgColor", "imgColor1", "imgColor2", "imgColor3"];
function subscribeMilestoneLayout(callback: () => void) {
  const query = window.matchMedia("(max-width: 1100px)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
const compactMilestones = () => window.matchMedia("(max-width: 1100px)").matches;
const desktopMilestones = () => false;
export function AboutPage({ content, edit, site }: { content: AboutContent; edit: Record<keyof AboutContent, EditAttr>; site: Site }) {
  const { milestones } = content;
  const company = site.settings;
  const [expanded, setExpanded] = useState(false);
  const [offset, setOffset] = useState(milestones.length);
  const [sliding, setSliding] = useState(false);
  const compact = useSyncExternalStore(subscribeMilestoneLayout, compactMilestones, desktopMilestones);
  const visibleMilestones = compact ? 2 : 3;
  const [esg, setEsg] = useState(0);
  function moveMilestones(direction: -1 | 1) {
    if (sliding) return;
    const next = offset + direction;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOffset(milestones.length + ((next % milestones.length) + milestones.length) % milestones.length);
      return;
    }
    setSliding(true);
    setOffset(next);
  }
  return (
    <main className={styles.about}>
      <Breadcrumbs items={[{ label: "About Us" }]} />
      <section className={styles.intro}>
        <img
          className={styles.introBackground}
          src={a("3860", "imgSectionBackground")}
          alt=""
        />
        <div className={`wide ${styles.introGrid}`}>
          <div className={styles.introCopy}>
            <Heading as="h1" value={content.intro_heading} edit={edit.intro_heading} />
            <Copy value={company.company_intro} edit={site.edit.company_intro} />
            {expanded && <div id="about-company-details">
              <Copy value={company.company_details} edit={site.edit.company_details} />
              <Copy value={company.company_range} edit={site.edit.company_range} />
              <Copy value={company.company_closing} edit={site.edit.company_closing} />
            </div>}
            <button
              className={styles.readMore}
              aria-expanded={expanded}
              aria-controls="about-company-details"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? content.read_less_label : content.read_more_label}{" "}
              <Icon name={expanded ? "arrow-up" : "chevron-down"} />
            </button>
          </div>
          <div className={styles.collage}>
            <div className={styles.collageTop} {...edit.collage_top}>
              <img
                src={content.collage_top.src}
                alt={content.collage_top.alt}
              />
            </div>
            <div className={styles.collageBottom} {...edit.collage_bottom}>
              <img
                src={content.collage_bottom.src}
                alt={content.collage_bottom.alt}
              />
            </div>
            <div className={styles.collageRight} {...edit.collage_right}>
              <img
                src={content.collage_right.src}
                alt={content.collage_right.alt}
              />
            </div>
            <img
              className={styles.decor}
              src={a("3860", "imgGroup1171274887")}
              alt=""
            />
            <img
              className={styles.decorSmall}
              src={a("3860", "imgGroup1171274886")}
              alt=""
            />
          </div>
        </div>
      </section>
      <section className={styles.values} id="core-values">
        <div className={styles.responsiveValuesBackground} aria-hidden="true">
          <img src="/sites/roofseal/about/core-values-mobile.webp" alt="" />
        </div>
        <img
          className={styles.valuesBackground}
          src="/sites/roofseal/about/core-values-desktop.webp"
          alt=""
        />
        <div className={`wide ${styles.valuesGrid}`}>
          <div className={styles.core}>
            <Heading value={content.values_heading} edit={edit.values_heading} />
            <div className={styles.valueGrid} {...edit.values}>
              {content.values.map(({ label }, index) => (
                <article data-fade key={index}>
                  <div className={styles.valueIcon}>
                    <span style={{ maskImage: `url(${a("3878", valueIcons[index % valueIcons.length])})` }} />
                  </div>
                  <h3>{label}</h3>
                </article>
              ))}
            </div>
          </div>
          <div className={styles.statements}>
            {([
              ["vision", "imgColor6"],
              ["mission", "imgColor7"],
            ] as const).map(([key, img]) => (
              <article key={img}>
                <header>
                  <div className={styles.valueIcon}>
                    <span style={{ maskImage: `url(${a("3878", img)})` }} />
                  </div>
                  <Heading value={content[`${key}_title`]} edit={edit[`${key}_title`]} />
                </header>
                <Plain value={content[`${key}_text`]} edit={edit[`${key}_text`]} />
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className={styles.team}>
        <img
          className={styles.teamLayer}
          src={a("3787", "imgSectionBackground1")}
          alt=""
        />
        <img
          className={styles.teamPhoto}
          {...edit.team_photo}
          src={content.team_photo.src}
          alt={content.team_photo.alt}
        />
        <div className={styles.teamCopy}>
          <Heading value={content.team_heading} edit={edit.team_heading} />
          <Plain value={content.team_text} edit={edit.team_text} />
        </div>
        <img
          className={styles.bottomCut}
          src={a("3787", "imgSectionBackground3")}
          alt=""
        />
      </section>
      <section className={styles.certificates}>
        <div className={`narrow ${styles.certGrid}`}>
          <div>
            <Heading value={content.certs_heading} edit={edit.certs_heading} />
            <Plain value={content.certs_text} edit={edit.certs_text} />
            <div className={styles.logos} {...edit.cert_logos}>
              {content.cert_logos.map((logo, i) => (
                <div key={i} className={styles[`logo${i}`]}>
                  <img src={logo.image} alt={logo.alt} />
                </div>
              ))}
            </div>
          </div>
          <div className={styles.certificateImages} {...edit.certificates}>
            {content.certificates.map((certificate, i) => (
              <div key={i}>
                <img
                  className={i ? styles.certificateSecond : styles.certificateFirst}
                  src={certificate.image}
                  alt={certificate.alt}
                />
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className={styles.milestones}>
        <img
          className={styles.topCut}
          src={a("3735", "imgSectionBackground")}
          alt=""
        />
        <div className="narrow">
          <div className={styles.centerHeading}>
            <Heading value={content.milestones_heading} edit={edit.milestones_heading} />
            <Plain value={content.milestones_text} edit={edit.milestones_text} />
          </div>
          <div className={styles.timeline}>
            <div className={styles.timelineLine} />
            <button
              className={`${styles.timelineArrow} ${styles.previous}`}
              onClick={() => moveMilestones(-1)}
              disabled={sliding}
              aria-label="Previous milestones"
            >
              <Icon name="chevron-left" />
            </button>
            <button
              className={`${styles.timelineArrow} ${styles.next}`}
              onClick={() => moveMilestones(1)}
              disabled={sliding}
              aria-label="Next milestones"
            >
              <Icon name="chevron-right" />
            </button>
            <div className={styles.milestoneViewport} aria-label="Roofseal milestones" aria-roledescription="carousel">
            <div
              className={styles.milestoneCards}
              {...edit.milestones}
              data-sliding={sliding}
              style={{ "--milestone-index": offset } as CSSProperties}
              onTransitionEnd={(event) => {
                if (event.target !== event.currentTarget || event.propertyName !== "transform") return;
                // Identical copies let the track wrap without a visible jump.
                setSliding(false);
                setOffset(milestones.length + offset % milestones.length);
              }}
            >
              {Array.from({ length: milestones.length * 3 }, (_, n) => {
                const { year, text, image } = milestones[n % milestones.length];
                return (
                  <article key={n} aria-hidden={n < offset || n >= offset + visibleMilestones}>
                    <span className={styles.calendar}>
                      <Icon name="calendar" />
                    </span>
                    <BlurHeading>
                      <em>{year}</em>
                    </BlurHeading>
                    {image && <img src={image} alt={`Roofseal in ${year}`} />}
                    <p>{text}</p>
                  </article>
                );
              })}
            </div>
            </div>
          </div>
        </div>
        <img
          className={styles.bottomCut}
          src={a("3735", "imgSectionBackground1")}
          alt=""
        />
      </section>
      <section className={styles.esg}>
        <div className={styles.esgHeading}>
          <Heading value={content.esg_heading} edit={edit.esg_heading} />
          <Plain value={content.esg_text} edit={edit.esg_text} />
        </div>
        <div className={`wide ${styles.esgPanels}`} {...edit.esg}>
          {content.esg.map(({ title, bullets, image }, i) => (
            <button
              key={i}
              onClick={() => setEsg(i)}
              onMouseEnter={() => setEsg(i)}
              className={`${styles.esgPanel} ${esg === i ? styles.esgActive : ""}`}
              aria-expanded={esg === i}
            >
              {image && <img src={image} alt="" />}
              <span className={styles.esgShade} />
              <span className={styles.esgCopy}>
                <h3>{title}</h3>
                <ul>
                  {bullets.split("\n").filter((line) => line.trim()).map((line, index) => (
                    <li key={index}>{line}</li>
                  ))}
                </ul>
              </span>
            </button>
          ))}
          <img
            className={styles.panelTop}
            src={a("3966", "imgSectionBackground4")}
            alt=""
          />
          <img
            className={styles.panelBottom}
            src={a("3966", "imgSectionBackground5")}
            alt=""
          />
        </div>
        <img
          className={styles.bottomCut}
          src={a("3966", "imgSectionBackground")}
          alt=""
        />
      </section>
    </main>
  );
}
