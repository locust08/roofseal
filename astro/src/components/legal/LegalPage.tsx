import type { LegalDocument, LegalView } from "../../content/legal";
import type { Site } from "../../content/types";
import { Banner, Breadcrumbs, Cta } from "../shared/ui";
import { Heading, Plain } from "../shared/Text";
import styles from "./legal.module.css";

export function LegalPage({ site, document, page }: { site: Site; document: LegalDocument; page: LegalView }) {
  const { content, edit } = page;
  return <main>
    <Breadcrumbs items={[{ label: content.banner_title }]} />
    <Banner title={content.banner_title} node="28352:1837" edit={edit.banner_title} />
    <article className={styles.body}>
      <aside className={styles.notice} aria-label="Draft status">
        <strong>Draft for client review</strong>
        <p>Generated draft copy for review by Roofseal. These terms and privacy statements have not been approved for publication.</p>
      </aside>
      <section className={styles.language} id="english" lang="en" aria-labelledby="english-heading">
        <Heading value={content.heading} edit={edit.heading} id="english-heading" />
        <Plain className={styles.intro} value={content.intro} edit={edit.intro} />
        <div {...edit.sections}>
          {content.sections.map((section, index) => <section className={styles.section} key={index}>
            <h3>{`${index + 1}. ${section.title}`}</h3>
            {section.paragraphs.map((paragraph, at) => <p key={at}>{paragraph}</p>)}
          </section>)}
        </div>
        <div className={styles.contact}>
          <h3>Contact Roofseal</h3>
          <a href="mailto:enquiry@roofseal.com.my">enquiry@roofseal.com.my</a>
          <a href={document === "privacy" ? "/terms-and-conditions" : "/privacy-policy"}>
            {document === "privacy" ? "Read our Terms & Conditions" : "Read our Privacy Policy"}
          </a>
        </div>
      </section>
    </article>
    <Cta site={site} />
  </main>;
}
