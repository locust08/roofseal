import type { ProductCardView } from "../../content/catalogue";
import { CategoryCard } from "../shared/ui";
import styles from "./catalog.module.css";
import { Img } from "../shared/Img";

export type CategoryCardView = { id: string; title: string; href: string; image: string };

export function CategoryGrid({ categories, columns = 3, variant }: { categories: CategoryCardView[]; columns?: 3 | 4; variant?: "insulation" | "gutter" }) {
  return (
    <div className={`${styles.categories} ${columns === 4 ? styles.fourColumns : ""} ${variant ? styles.insulationCards : ""}`}>
      {categories.map((category) => <CategoryCard key={category.id} image={category.image} title={category.title} href={category.href} />)}
    </div>
  );
}

export function ProductGrid({ products }: { products: ProductCardView[] }) {
  return (
    <div className={styles.products}>
      {products.map((product) => (
        <a data-fade className={styles.product} key={product.id} href={product.href}>
          {product.image && <Img sizes="(max-width: 700px) 100vw, 33vw" src={product.image} alt={product.title} />}
          <div className={styles.productCopy}>
            <span>{product.category}</span>
            <h3>{product.title}</h3>
          </div>
        </a>
      ))}
    </div>
  );
}
