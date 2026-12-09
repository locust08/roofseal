import type { DoorsFramesView } from "../../content/doors-frames";
import type { Site } from "../../content/types";
import { Banner, Breadcrumbs, CategoryCard, Cta } from "../shared/ui";
import { Copy, Heading } from "../shared/Text";
import styles from "../catalog/catalog.module.css";
import divisionStyles from "./divisions.module.css";

export function DoorsFramesPage({ site, page }: { site: Site; page: DoorsFramesView }) {
  const { content, edit } = page;
  return <main>
    <Breadcrumbs items={[{ label: "Products", href: "/metal-roofing-division" }, { label: content.banner_title }]} />
    <Banner title={content.banner_title} node="28352:1837" imageSrc={content.banner_image} edit={edit.banner_title} />
    <section className={styles.body}>
      <div className={styles.intro} data-fade>
        <Heading value={content.intro_heading} edit={edit.intro_heading} />
        <Copy value={content.intro_text} edit={edit.intro_text} />
      </div>
      <hr className={styles.divider} />
      <div className={divisionStyles.categories} {...edit.categories}>
        {content.categories.map((card) => <CategoryCard key={card.slug} title={card.title} image={card.image} href={card.href} />)}
      </div>
    </section>
    <Cta site={site} />
  </main>;
}
