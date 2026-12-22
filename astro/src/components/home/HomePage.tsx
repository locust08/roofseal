import { useRef, useState, type ReactNode } from "react";
import { Testimonials } from "../shared/Testimonials";
import type { HomeView } from "../../content/home";
import type { Site } from "../../content/types";
import { asset } from "../shared/assets";
import { BlurHeading } from "../shared/BlurHeading";
import { useQuote } from "../shared/site-shell";
import { Copy, Heading, inline, Plain } from "../shared/Text";
import { Cta, Icon, SectionTitle } from "../shared/ui";
import { CardSwap, type CardSwapHandle } from "./motion/CardSwap";
import s from "./home.module.css";
import { Img } from "../shared/Img";

const a = (node: string, v: string) => asset(node, v);
const divisionHrefs = ["/metal-roofing-division", "/doors-frames-division"];

type Props = HomeView & { site: Site };

function Destination({ children, className, label, href }: { children: ReactNode; className?: string; label: string; href?: string }) {
  const { notify } = useQuote();
  if (href) return <a href={href} className={className}>{children}</a>;
  return (
    <button type="button" className={className} aria-label={label} onClick={() => notify(`${label}: the destination screen is not included in the supplied design.`)}>
      {children}
    </button>
  );
}

function RoundArrow() {
  return <span className={s.round}><Icon name="arrow-right" /></span>;
}

function Hero({ content, edit }: Pick<Props, "content" | "edit">) {
  const [front, setFront] = useState(0);
  const swap = useRef<CardSwapHandle>(null);
  return (
    <section className={s.hero}>
      <Img priority className={s.heroBackground} src="/sites/roofseal/shared/hero-shader-background.png" alt="" />
      <div className={`wide ${s.heroInner}`}>
        <div className={s.heroCopy} data-fade>
          <Plain value={content.hero_eyebrow} edit={edit.hero_eyebrow} />
          <Heading as="h1" value={content.hero_heading} edit={edit.hero_heading} />
        </div>
        <div className={s.heroCards} {...edit.hero_cards}>
          <CardSwap ref={swap} width={700} height={525} cardDistance={130} verticalDistance={-130} padding={0} preserveCardSize
            depth={100} skewAmount={0} visibleCards={2} autoplay delay={4800} speed={0.8} bounce={0.25}
            parallax={0} hoverSpread={0} dim={0.8} cardRadius={0} intro={false} onChange={setFront}>
            {content.hero_cards.map((card, index) => <a
              key={divisionHrefs[index]}
              href={divisionHrefs[index]}
              draggable={false}
              className={`${s.heroDivisionCard} ${index === 0 ? s.metalHeroCard : ""} ${front === index ? s.frontCard : s.backCard}`}
              role={front === index ? undefined : "button"}
              aria-label={front === index ? card.label : `Show ${card.label} card`}
              onKeyDown={(event) => {
                if (front !== index && event.key === " ") { event.preventDefault(); swap.current?.next(); }
              }}
            >
              <Img priority src={card.image} alt="" draggable={false} />
              <div>{card.label}<RoundArrow /></div>
            </a>)}
          </CardSwap>
          <div className={s.heroDots}>
            {content.hero_cards.map((card, index) => <button key={divisionHrefs[index]} type="button" aria-label={`Show ${card.label} card`} aria-current={front === index}
              onClick={() => { if (front !== index) swap.current?.next(); }} />)}
          </div>
        </div>
        <div className={s.credentials} {...edit.credentials}>
          {content.credentials.map((credential, i) => (
            <div data-fade data-fade-sequence={i} key={i}>
              <span className={s.credentialIcon}><Img src={credential.image} alt="" /></span>
              <strong>{credential.label.split("\n").flatMap((line, row) => (row ? [<br key={row} />, line] : [line]))}</strong>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Intro({ content, edit, site }: Pick<Props, "content" | "edit" | "site">) {
  const [expanded, setExpanded] = useState(false);
  const company = site.settings;
  return (
    <section className={`wide ${s.intro}`}>
      <video className={s.manufacturingVideo} controls muted playsInline preload="metadata" poster={a("28318:3279", "imgSubtract")} aria-label="Roofseal metal roofing manufacturing process">
        <source src="/sites/roofseal/video/roofseal-manufacturing.mp4" type="video/mp4" />
        Your browser does not support this video. <a href="/sites/roofseal/video/roofseal-manufacturing.mp4">Download the manufacturing video</a>.
      </video>
      <div>
        <Heading value={content.intro_heading} edit={edit.intro_heading} />
        <Copy value={company.company_intro} edit={site.edit.company_intro} />
        {expanded && <div id="home-company-details">
          <Copy value={company.company_details} edit={site.edit.company_details} />
          <Copy value={company.company_closing} edit={site.edit.company_closing} />
        </div>}
        <button className={s.learn} aria-expanded={expanded} aria-controls="home-company-details" onClick={() => setExpanded(!expanded)}>
          {expanded ? content.read_less_label : content.read_more_label} <Icon name={expanded ? "arrow-up" : "chevron-down"} />
        </button>
        {expanded && <a className={s.aboutLink} href="/about">{content.about_link_label} <Icon name="arrow-right" /></a>}
      </div>
    </section>
  );
}

function Building({ content, edit, markers }: Pick<Props, "content" | "edit" | "markers">) {
  // The marker named by the entry opens first, if it is still shown; otherwise none does.
  const [selected, setSelected] = useState<number | null>(() => {
    const index = markers.findIndex((point) => point.key === content.first_marker);
    return index < 0 ? null : index;
  });
  const triggers = useRef<(HTMLButtonElement | null)[]>([]);
  const active = selected === null ? undefined : markers[selected];
  function closePopup() {
    setSelected(null);
    if (selected !== null) triggers.current[selected]?.focus();
  }
  return (
    <section className={s.building} onKeyDown={(event) => { if (event.key === "Escape" && active) closePopup(); }}>
      <Img className={s.topEdge} src={a("28318:3214", "imgSectionBackground")} alt="" />
      <SectionTitle description={<span {...edit.building_text}>{content.building_text}</span>}>
        {inline(content.building_heading)}
      </SectionTitle>
      <div className={s.buildingImage} {...edit.markers}>
        <Img className={s.ellipse} src={a("28318:3214", "imgEllipse4")} alt="" />
        <div className={s.buildingMask} style={{ maskImage: `url(${a("28318:3214", "imgRoofsealBuilding3")})` }}>
          <Img src={a("28318:3214", "imgRoofsealBuilding2")} alt="Cutaway of a building showing Roofseal roofing and door systems" />
        </div>
        {markers.map((point, i) => (
          <button
            key={point.key}
            ref={(element) => { triggers.current[i] = element; }}
            className={`${s.hotspot} ${selected === i ? s.selected : ""}`}
            style={{ left: `calc(50% + ${(point.x / 1240) * 100 - 50}% * var(--house-scale, 1))`, top: `calc(50% + ${(point.y / 800) * 100 - 50}% * var(--house-scale, 1))` }}
            onClick={() => setSelected(selected === i ? null : i)}
            aria-label={`View ${point.label}`}
            title={point.label}
            aria-expanded={selected === i}
            aria-controls={selected === i ? "building-product-information" : undefined}
          ><span /></button>
        ))}
        {active && (
          <div key={active.key} className={s.productPopup} id="building-product-information" role="region" aria-label={active.label}>
            <div><strong>{active.label}</strong><button aria-label="Close product information" onClick={closePopup}><Icon name="close" /></button></div>
            <section>
              <div className={`${s.hotspotArtwork} ${active.brand === "sealframe" ? s.frameArtwork : ""}`}>
                <Img src={active.image} alt={active.label} />
                {active.brand && <Img className={s.hotspotBrand} src={`/sites/roofseal/hotspots/${active.brand}-logo.webp`} alt="" />}
              </div>
              <a href={active.href} className={s.learn} aria-label={`Learn more about ${active.label}`}>Learn More <Icon name="chevron-right" /></a>
            </section>
          </div>
        )}
      </div>
    </section>
  );
}

function Divisions({ content, edit }: Pick<Props, "content" | "edit">) {
  return (
    <section className={s.divisions}>
      <Img className={s.divisionBg} src={a("28318:3194", "imgSectionBackground")} alt="" />
      <div className={s.blueOverlay} />
      <Img className={s.topEdge} src={a("28318:3194", "imgSectionBackground1")} alt="" />
      <div className={`wide ${s.divisionContent}`}>
        <SectionTitle description={<span {...edit.divisions_text}>{content.divisions_text}</span>}>{inline(content.divisions_heading)}</SectionTitle>
        <div className={s.divisionGrid} {...edit.divisions}>
          {content.divisions.map((card, index) => (
            <Destination href={divisionHrefs[index]} label={card.title} key={index} className={s.divisionCard}>
              <Img src={card.image} alt={card.title} />
              <Img className={s.hoverImage} src={card.hover} alt="" />
              <div>
                <section>
                  <BlurHeading>{card.title}</BlurHeading>
                  <p>{card.text}</p>
                </section>
                <RoundArrow />
              </div>
            </Destination>
          ))}
        </div>
      </div>
      <Img className={s.bottomEdge} src={a("28318:3194", "imgSectionBackground2")} alt="" />
    </section>
  );
}

function Brands({ content, edit }: Pick<Props, "content" | "edit">) {
  return (
    <section className={`wide ${s.brands}`}>
      <Heading value={content.brands_heading} edit={edit.brands_heading} />
      <div {...edit.brands}>
        {content.brands.map((card, index) => (
          <Destination key={index} label={card.name}>
            <Img src={card.image} alt={card.name} />
            <div className={s.brandHover}>
              <Img src={card.hover} alt="" />
              <section>
                <h3>{card.title}</h3>
                <p><b>{card.name}</b> {card.text}</p>
              </section>
            </div>
          </Destination>
        ))}
      </div>
    </section>
  );
}

function Projects({ content, edit, projects: divisions }: Pick<Props, "content" | "edit" | "projects">) {
  const [tab, setTab] = useState(0);
  const [offset, setOffset] = useState(0);
  const division = divisions[tab];
  const projects = division.projects;
  // Three cards at a time. With three or fewer there is nothing to turn.
  const visible = Math.min(3, projects.length);
  const turn = projects.length > 3;
  return (
    <section className={s.projects} id="projects">
      <SectionTitle description={<span {...edit.projects_text}>{content.projects_text}</span>}>{inline(content.projects_heading)}</SectionTitle>
      <div className={s.tabs} role="tablist" aria-label="Project division">
        {divisions.map((item, i) => (
          <button key={item.slug} role="tab" aria-selected={tab === i} className={tab === i ? s.active : ""} onClick={() => { setTab(i); setOffset(0); }}>
            {item.title}
          </button>
        ))}
      </div>
      <div className={s.projectCarousel}>
        {turn && <button className={`${s.carouselArrow} ${s.previous}`} aria-label="Previous projects" onClick={() => setOffset((offset + projects.length - 1) % projects.length)}><Icon name="chevron-left" /></button>}
        <div className={s.projectGrid}>
          {Array.from({ length: visible }, (_, i) => {
            const p = projects[(i + offset) % projects.length];
            return (
              <article data-fade key={p.id}>
                {p.image && <Img src={p.image} alt={p.alt} />}
                <div style={{ backgroundImage: `url(${a("28318:3075", "imgSubtract1")})` }}>
                  <strong>{p.title}</strong>
                  <p>{p.location}</p>
                </div>
              </article>
            );
          })}
        </div>
        {turn && <button className={`${s.carouselArrow} ${s.next}`} aria-label="Next projects" onClick={() => setOffset((offset + 1) % projects.length)}><Icon name="chevron-right" /></button>}
      </div>
      <a className={s.viewProjects} href={`/portfolio/${division.slug}`}>{`View All ${division.title} Projects`} <Icon name="arrow-right" /></a>
    </section>
  );
}

export function HomePage(props: Props) {
  const { site, content, edit, markers, projects } = props;
  return (
    <main>
      <Hero content={content} edit={edit} />
      <Intro content={content} edit={edit} site={site} />
      <Building content={content} edit={edit} markers={markers} />
      <Divisions content={content} edit={edit} />
      <Brands content={content} edit={edit} />
      <Projects content={content} edit={edit} projects={projects} />
      <Testimonials site={site} />
      <Cta site={site} />
    </main>
  );
}
