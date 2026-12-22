import type { MaterialsView } from "../../content/materials";
import type { Site } from "../../content/types";
import { BlurHeading } from "../shared/BlurHeading";
import { RichText } from "../resources/RichText";
import { Banner, Breadcrumbs, Cta } from "../shared/ui";
import { Heading } from "../shared/Text";
import { MaterialTabs } from "./MaterialTabs";
import styles from "./materials.module.css";
import { Img } from "../shared/Img";

export function BluescopeMaterialsPage({ site, page }: { site: Site; page: MaterialsView }) {
  const { banner, introduction, sections, materials, excerpt } = page;
  const { content, edit } = banner;
  return <main>
    <Breadcrumbs items={[{ label: "Resources", href: "/resources" }, { label: "BlueScope Materials" }]} />
    <Banner title={content.title} node="28352:1837" imageSrc={content.image || undefined} edit={edit.title} />
    <div className={`wide ${styles.body}`}>
      <div className={styles.overview}>
      <section className={styles.introduction}>
        <Heading value={content.heading} edit={edit.heading} />
        {introduction.length ? <RichText value={introduction} /> : excerpt && <p>{excerpt}</p>}
      </section>
      {!!materials.length && <section className={styles.comparison} aria-labelledby="material-comparison-title">
        <BlurHeading id="material-comparison-title">Steel Supplied by BlueScope Malaysia</BlurHeading>
        <div className={styles.tableScroll} role="region" aria-label="Steel coating and warranty comparison" tabIndex={0}>
          <table>
            <thead><tr><th scope="col">Material</th><th scope="col">Coating mass</th><th scope="col">Warranty against perforation by corrosion</th></tr></thead>
            <tbody>{materials.map((material, index) => <tr key={index}>
              <th scope="row">{material.name}</th><td>{material.coatingMass}</td><td>{material.warranty}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <p className={styles.note}>Coating and warranty information is reproduced from Roofseal’s materials guide. Actual warranty eligibility and terms are subject to confirmation with Roofseal.</p>
      </section>}
      </div>
      <MaterialTabs tabs={sections.map((section) => ({
        id: section.id,
        label: section.label,
        children: <>
          {section.content.length ? <RichText value={section.content} /> : <BlurHeading>{section.label} Steel</BlurHeading>}
          <figure className={styles.colourChart}>
            <a href={section.image} target="_blank" rel="noreferrer" aria-label={`Open full-size ${section.label} colour chart in a new tab`}>
              <Img src={section.image} alt={section.alt} width={1811} height={2560} />
            </a>
            <figcaption>{section.label} colour chart. Select the chart to view full size. Colours shown are for reference; confirm your selection with Roofseal.</figcaption>
          </figure>
        </>,
      }))} />
    </div>
    <Cta site={site} />
  </main>;
}
