import { bannerFor, blogCategories, resourceHref, type ResourceView } from "../../content/resource-links";
import type { Site } from "../../content/types";
import { BlurHeading } from "../shared/BlurHeading";
import { Banner, Breadcrumbs, Cta, Icon } from "../shared/ui";
import catalog from "../catalog/catalog.module.css";
import styles from "./resources.module.css";

const sections = [
  { label: "Catalogues", href: "/catalogues" },
  { label: "Materials", href: "/materials-from-bluescope-malaysia" },
  ...blogCategories.map(({ label, href }) => ({ label, href })),
];

export type ResourceListingProps = { kind: "resources" | "catalogues"; resources: ResourceView[] };

export function ResourceListing({ site, kind, resources }: ResourceListingProps & { site: Site }) {
  const catalogues = kind === "catalogues";
  const title = catalogues ? "Catalogues" : "Resources";
  return <main>
    <Breadcrumbs items={[...(catalogues ? [{ label: "Resources", href: "/resources" }] : []), { label: title }]} />
    <Banner title={title} node="28352:1837" imageSrc={bannerFor(title)} />
    <section className={styles.body}>
      <div className={styles.intro}>
        <BlurHeading>{catalogues ? "Explore Our Catalogues" : "Roofseal Resources"}</BlurHeading>
        <p>{catalogues ? "Browse Roofseal product catalogues and technical documents. Select a catalogue to open its PDF in a new tab." : "Browse Roofseal catalogues, material guides and roofing information."}</p>
      </div>
      {!catalogues && <nav className={styles.navigation} aria-label="Resource sections">{sections.map((item) => <a key={item.href} href={item.href}>{item.label}</a>)}</nav>}
      <div className={`${catalog.products} ${catalogues ? styles.catalogueGrid : ""}`}>{resources.map((resource) => <a data-fade className={catalog.product} href={resourceHref(resource)} target={resource.type === "catalogue" ? "_blank" : undefined} rel={resource.type === "catalogue" ? "noopener noreferrer" : undefined} key={resource.id}>
        {resource.cover ? <img src={resource.cover} alt={resource.title} /> : <div className={styles.fileIcon}><Icon name={resource.type === "article" ? "comments" : "download"} /></div>}
        <div className={catalog.productCopy}><span>{resource.type === "article" ? "Article" : resource.type}</span><h3>{resource.title}</h3></div>
      </a>)}</div>
      {!resources.length && <p className={styles.empty}>New resources will appear here when available.</p>}
    </section><Cta site={site} />
  </main>;
}
