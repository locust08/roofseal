import type { CategoryEdit, CategoryView, ProductCardView } from "../../content/catalogue";
import type { Site } from "../../content/types";
import { Heading, Plain } from "../shared/Text";
import { Banner, Breadcrumbs, Cta } from "../shared/ui";
import { CategoryGrid, ProductGrid, type CategoryCardView } from "./catalog-grids";
import { CategoryInformation } from "./CategoryInformation";
import styles from "./catalog.module.css";

export type CategoryPageProps = { category: CategoryView; subcategories: CategoryCardView[]; products: ProductCardView[]; edit: CategoryEdit };

export function CategoryPage({ site, category, subcategories, products, edit }: CategoryPageProps & { site: Site }) {
  const insulation = category.slug === "insulation";
  const variant = insulation ? "insulation" : category.slug === "gutter-roof-component" ? "gutter" : undefined;
  return <main>
    <Breadcrumbs items={[{ label: "Products", href: "/metal-roofing-division" }, { label: category.title }]} />
    <Banner title={category.title} node="28352:1837" imageSrc={category.banner} edit={edit.banner_image} />
    <section className={styles.body}>
      <div className={styles.intro}>
        <Heading value={category.heading || category.title} edit={category.heading ? edit.heading : edit.title} />
        <Plain value={category.description} edit={edit.description} />
      </div>
      <hr className={styles.divider} />
      {subcategories.length > 0 && <CategoryGrid categories={subcategories} variant={variant} columns={variant ? 4 : 3} />}
      {!insulation && products.length > 0 && <ProductGrid products={products} />}
    </section>
    <CategoryInformation columns={category.columns} image={category.image} insulation={insulation} edit={edit} />
    <Cta site={site} />
  </main>;
}
