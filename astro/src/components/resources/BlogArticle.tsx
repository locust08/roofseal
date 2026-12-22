import { bannerFor, blogCategories } from "../../content/resource-links";
import type { ResourceDetail, ResourceEdit } from "../../content/resources";
import type { Site } from "../../content/types";
import { BlurHeading } from "../shared/BlurHeading";
import { isEditing, Plain, Raw } from "../shared/Text";
import { Banner, Breadcrumbs, Cta } from "../shared/ui";
import { RichText } from "./RichText";
import styles from "./resources.module.css";
import { Img } from "../shared/Img";

export type DetailProps = { resource: ResourceDetail; edit: ResourceEdit };

export function BlogArticle({ site, resource, edit }: DetailProps & { site: Site }) {
  const section = blogCategories.find((item) => item.value === resource.category)!;
  return <main><Breadcrumbs items={[{ label: "Blogs", href: "/blogs" }, { label: section.label, href: section.href }, { label: resource.title }]} />
    <Banner title={section.label} node="28352:1837" imageSrc={bannerFor(section.label)} headingLevel="p" />
    <article className={styles.article}>
      <a href={section.href}>‹ Back to {section.label}</a>
      {resource.draft && <p className={styles.previewIntro}><strong>Draft for client review.</strong> This generated copy has not been approved for publication.</p>}
      <p className={styles.eyebrow}>{section.label}</p>
      {isEditing(edit.title) ? <Raw as="h1" value={resource.title} edit={edit.title} /> : <BlurHeading as="h1">{resource.title}</BlurHeading>}
      {resource.excerpt && <Plain value={resource.excerpt} edit={edit.excerpt} />}
      {resource.cover && <Img priority className={styles.cover} src={resource.cover} alt={resource.title} {...edit.cover_image} />}
      <RichText value={resource.content} />
      <p><a href="/contact-us">Contact Roofseal</a> to discuss your project.</p>
    </article><Cta site={site} />
  </main>;
}
