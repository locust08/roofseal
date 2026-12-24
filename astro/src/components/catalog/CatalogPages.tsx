import type { CoveringView, DivisionView, SystemView } from "../../content/catalog-pages";
import type { Site } from "../../content/types";
import { asset } from "../shared/assets";
import { Banner, Breadcrumbs, Cta } from "../shared/ui";
import { Copy, Heading, Plain, Title } from "../shared/Text";
import { CategoryGrid, ProductGrid } from "./catalog-grids";
import styles from "./catalog.module.css";
import { Img } from "../shared/Img";

const productsCrumb = { label: "Products", href: "/metal-roofing-division" };
const divisionCrumb = { label: "Metal Roofing Division", href: "/metal-roofing-division" };

export function DivisionPage({ site, page }: { site: Site; page: DivisionView }) {
  const { content, edit } = page;
  return <>
    <Breadcrumbs items={[productsCrumb, { label: "Metal Roofing Division" }]} />
    <Banner title={content.banner_title} node="28352:1837" imageSrc={content.banner_image || undefined} edit={edit.banner_title} />
    <section className={styles.body}>
      <div className={styles.intro} data-fade>
        <Heading value={content.intro_heading} edit={edit.intro_heading} />
        <Copy value={content.intro_text} edit={edit.intro_text} />
      </div>
      <hr className={styles.divider} />
      <CategoryGrid categories={page.categories} />
    </section>
    <Cta site={site} />
  </>;
}

export function CoveringPage({ site, page }: { site: Site; page: CoveringView }) {
  const { content, edit } = page;
  const groups = [{ key: "metal", heading: content.faq_metal_heading, edit: edit.faq_metal_heading }, { key: "shingles", heading: content.faq_shingles_heading, edit: edit.faq_shingles_heading }];
  return <>
    <Breadcrumbs items={[productsCrumb, divisionCrumb, { label: "Roof Covering" }]} />
    <Banner variant="covering" title={content.banner_title} node="28352:2029" imageSrc={content.banner_image || undefined} edit={edit.banner_title} />
    <section className={`${styles.body} ${styles.covering}`}>
      <div className={styles.intro} data-fade>
        <Heading value={content.intro_heading} edit={edit.intro_heading} />
        <p>{page.description}</p>
      </div>
      <hr className={styles.divider} />
      <CategoryGrid categories={page.categories} />
    </section>
    <section className={styles.faq}>
      <Img className={styles.cut} src={asset("28352:1975", "imgSectionBackground")} alt="" />
      <div className={styles.columns}>
        {groups.map((group) => <div key={group.key}>
          <Title value={group.heading} edit={group.edit} />
          {page.faqs.filter((faq) => faq.group === group.key).map((faq, index) => <details key={`${faq.question}-${index}`} open={group.key === "metal" && index === 0}>
            <summary>{faq.question}</summary><p>{faq.answer}</p>
          </details>)}
        </div>)}
      </div>
    </section>
    <Cta site={site} />
  </>;
}

export function SystemPage({ site, page }: { site: Site; page: SystemView }) {
  const { content, edit } = page;
  return <>
    <Breadcrumbs items={[productsCrumb, divisionCrumb, { label: "Roof Covering", href: "/roof-covering" }, { label: "Metal Roof System" }]} />
    <Banner variant="system" title={content.banner_title} node="28383:5381" imageSrc={content.banner_image || undefined} edit={edit.banner_title} />
    <section className={`${styles.body} ${styles.system}`}>
      <div className={styles.intro} data-fade>
        <Heading value={content.intro_heading} edit={edit.intro_heading} />
        <p>{page.description}</p>
      </div>
      <hr className={styles.divider} />
      <ProductGrid products={page.products} />
    </section>
    <section className={styles.info}>
      <Img className={styles.cut} src={asset("28401:5604", "imgSectionBackground")} alt="" />
      <div className={styles.columns}>
        <div>
          <Title value={content.more_title} edit={edit.more_title} />
          <Plain value={content.more_text} edit={edit.more_text} />
        </div>
        <div>
          <Title value={content.types_title} edit={edit.types_title} />
          <ul {...edit.types}>{content.types.map((type, index) => <li key={index}>{type}</li>)}</ul>
        </div>
      </div>
    </section>
    <Cta site={site} />
  </>;
}
