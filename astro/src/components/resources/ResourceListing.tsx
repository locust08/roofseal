import type { BannerView } from "../../content/banners";
import { blogCategories, resourceHref, type ResourceView } from "../../content/resource-links";
import type { Site } from "../../content/types";
import { Heading, Plain } from "../shared/Text";
import { Banner, Breadcrumbs, Cta, Icon } from "../shared/ui";
import catalog from "../catalog/catalog.module.css";
import styles from "./resources.module.css";
import { thumb } from "../../lib/thumb";
import { Img } from "../shared/Img";

const sections = [
  { label: "Catalogues", href: "/catalogues" },
  { label: "Materials", href: "/materials-from-bluescope-malaysia" },
  ...blogCategories.map(({ label, href }) => ({ label, href })),
];

export type ResourceListingProps = { kind: "resources" | "catalogues"; resources: ResourceView[]; banner: BannerView };

export function ResourceListing({ site, kind, resources, banner }: ResourceListingProps & { site: Site }) {
  const { content, edit } = banner;
  const catalogues = kind === "catalogues";
  const title = catalogues ? "Catalogues" : "Resources";
  return <main>
    <Breadcrumbs items={[...(catalogues ? [{ label: "Resources", href: "/resources" }] : []), { label: title }]} />
    <Banner title={content.title} node="28352:1837" imageSrc={content.image || undefined} edit={edit.title} />
    <section className={styles.body}>
      <div className={styles.intro}>
        <Heading value={content.heading} edit={edit.heading} />
        <Plain value={content.intro} edit={edit.intro} />
      </div>
      {!catalogues && <nav className={styles.navigation} aria-label="Resource sections">{sections.map((item) => <a key={item.href} href={item.href}>{item.label}</a>)}</nav>}
      <div className={`${catalog.products} ${catalogues ? styles.catalogueGrid : ""}`}>{resources.map((resource) => <a data-fade className={catalog.product} href={resourceHref(resource)} target={resource.type === "catalogue" ? "_blank" : undefined} rel={resource.type === "catalogue" ? "noopener noreferrer" : undefined} key={resource.id}>
        {resource.cover ? <Img src={thumb(resource.cover, 640)} alt={resource.title} /> : <div className={styles.fileIcon}><Icon name={resource.type === "article" ? "comments" : "download"} /></div>}
        <div className={catalog.productCopy}><span>{resource.type === "article" ? "Article" : resource.type}</span><h3>{resource.title}</h3></div>
      </a>)}</div>
      {!resources.length && <p className={styles.empty}>New resources will appear here when available.</p>}
    </section><Cta site={site} />
  </main>;
}
