import type { Site } from "../../content/types";
import { BlurHeading } from "../shared/BlurHeading";
import { isEditing, Plain, Raw } from "../shared/Text";
import { Breadcrumbs, Cta, Icon } from "../shared/ui";
import type { DetailProps } from "./BlogArticle";
import { RichText } from "./RichText";
import styles from "./detail.module.css";
import { Img } from "../shared/Img";

export function ResourceDetailPage({ site, resource, edit }: DetailProps & { site: Site }) {
  const { files, materials, images } = resource;
  return <main>
    <Breadcrumbs items={[{ label: "Resources", href: "/resources" }, { label: resource.title }]} />
    <article className={`${styles.prose} narrow`}>
      <a href="/resources" className={styles.back}><Icon name="chevron-left" /> Back</a>
      {isEditing(edit.title) ? <Raw as="h1" value={resource.title} edit={edit.title} /> : <BlurHeading as="h1">{resource.title}</BlurHeading>}
      {resource.excerpt && <Plain value={resource.excerpt} edit={edit.excerpt} />}
      {files.map((file) => <a className={styles.download} href={file.url} target="_blank" rel="noreferrer" key={file.url}><Icon name="download" /> {files.length === 1 ? "Download Catalogue" : file.label}</a>)}
      <RichText value={resource.content} />
      {materials.length > 0 && <div className={styles.tableScroll}><table>
        <thead><tr><th>Material</th><th>Coating mass</th><th>Warranty against perforation by corrosion</th></tr></thead>
        <tbody>{materials.map((material, i) => <tr key={i}><th>{material.name}</th><td>{material.coatingMass}</td><td>{material.warranty}</td></tr>)}</tbody>
      </table></div>}
      {images.length > 0 && <div className={styles.gallery}>{images.map((image) => <a href={image.url} target="_blank" rel="noreferrer" key={image.url}><Img src={image.url} alt={image.alt} /></a>)}</div>}
    </article>
    <Cta site={site} />
  </main>;
}
