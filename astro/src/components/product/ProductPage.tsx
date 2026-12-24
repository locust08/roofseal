import { useState } from "react";
import type { ProductCardView, ProductEdit, ProductView } from "../../content/catalogue";
import { asset } from "../shared/assets";
import { BlurHeading } from "../shared/BlurHeading";
import { useQuote } from "../shared/site-shell";
import { isEditing, Plain, Raw } from "../shared/Text";
import { Breadcrumbs, DiagonalButton, Icon } from "../shared/ui";
import { ProductInformation } from "./ProductInformation";
import styles from "./product.module.css";
import { Img } from "../shared/Img";

export function ProductPage({ product, related, edit }: { product: ProductView; related: ProductCardView[]; edit: ProductEdit }) {
  const [selected, setSelected] = useState(0);
  const { addQuote, items } = useQuote();
  const images = product.gallery.length ? product.gallery : product.image ? [{ url: product.image, alt: product.title }] : [];
  const quoted = items.some((item) => item.slug === product.slug);
  return (
    <main>
      <Breadcrumbs items={[{ label: "Products", href: "/metal-roofing-division" }, ...product.categories, { label: product.title }]} />
      <section className={styles.detail}>
        <div className={`${styles.detailGrid} narrow`}>
          <div className={styles.gallery}>
            <a href={product.categories.at(-1)?.href || "/metal-roofing-division"} className={styles.back}>
              <Icon name="chevron-left" /> Back
            </a>
            <div className={styles.largeImage} {...edit.gallery}>
              {images.length ? <Img priority sizes="(max-width: 900px) 100vw, 50vw" src={images[selected]?.url || images[0].url} alt={images[selected]?.alt || product.title} /> : <div className={styles.pendingImage}>Product image awaiting approval</div>}
            </div>
            <div className={styles.thumbnails}>
              {images.map((image, i) => <button key={`${image.url}-${i}`} aria-label={`View ${image.alt || `image ${i + 1}`}`} aria-pressed={selected === i} onClick={() => setSelected(i)}>
                <Img src={image.url} alt={image.alt} />
              </button>)}
            </div>
          </div>
          <div className={styles.info}>
            {isEditing(edit.title) ? <Raw as="h1" value={product.title} edit={edit.title} /> : <BlurHeading as="h1">{product.title}</BlurHeading>}
            <div className={styles.description}>
              <BlurHeading>Product Description</BlurHeading>
              {product.features.length ? <ul {...edit.features}>{product.features.map((feature, i) => <li key={i}>{feature}</li>)}</ul> : <Plain value={product.description} edit={edit.description} />}
              {product.specifications.length > 0 && <dl {...edit.specifications}>{product.specifications.map((spec) => <div key={spec.label}><dt>{spec.label}</dt><dd>{spec.value}</dd></div>)}</dl>}
            </div>
            <div className={styles.actions}>
              <DiagonalButton onClick={() => addQuote(product)}>{quoted ? "Added to Quote" : "Add to Quote"}</DiagonalButton>
              {product.catalogue && <a className={styles.catalogue} href={product.catalogue} target="_blank" rel="noreferrer">Download Catalogue <Icon name="download" /></a>}
            </div>
            <div className={styles.metadata}>
              <p><strong>Category:</strong>{product.categories.map((category) => <a key={category.href} href={category.href}>{category.label}</a>)}</p>
              {product.sku && <p><strong>SKU:</strong><span>{product.sku}</span></p>}
            </div>
          </div>
        </div>
      </section>
      <ProductInformation more={product.more} application={product.applicationInformation} edit={edit} />
      {related.length > 0 && <section className={styles.recommendations}>
        <Img className={styles.topCut} src={asset("28318:4405", "imgSectionBackground1")} alt="" />
        <div className="narrow">
          <BlurHeading>You Might Also Like</BlurHeading>
          <div className={styles.cards}>{related.map((item) => <a data-fade key={item.id} className={styles.card} href={item.href}>
            {item.image && <Img sizes="(max-width: 700px) 100vw, 33vw" src={item.image} alt={item.title} />}<div><p>{item.category}</p><h3>{item.title}</h3></div>
          </a>)}</div>
        </div>
        <Img className={styles.bottomCut} src={asset("28318:4405", "imgSectionBackground")} alt="" />
      </section>}
    </main>
  );
}
