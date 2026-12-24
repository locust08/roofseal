import type { WhyView } from "../../content/why";
import type { Site } from "../../content/types";
import { Banner, Breadcrumbs, Cta } from "../shared/ui";
import { Heading, Plain } from "../shared/Text";
import styles from "./why.module.css";
import { Img } from "../shared/Img";

export function WhyPage({ site, page }: { site: Site; page: WhyView }) {
  const { content, edit } = page;
  return <main>
    <Breadcrumbs items={[{ label: content.banner_title }]} />
    <Banner title={content.banner_title} node="28352:1837" imageSrc={content.banner_image} edit={edit.banner_title} />
    <section className={styles.body}>
      <div className={styles.intro} data-fade>
        <Heading value={content.intro_heading} edit={edit.intro_heading} />
        <Plain value={content.intro_text} edit={edit.intro_text} />
      </div>
      <div className={styles.grid} {...edit.benefits}>
        {content.benefits.map((benefit, index) => <article key={index} data-benefit={benefit.icon} className={styles.card}>
          <div className={styles.icon}><Img src={`/sites/roofseal/why/${benefit.icon}.png`} alt="" width={50} height={50} /></div>
          <h3>{benefit.title}</h3><p>{benefit.text}</p>
        </article>)}
      </div>
    </section>
    <Cta site={site} />
  </main>;
}
