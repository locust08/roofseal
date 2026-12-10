import type { BannerView } from "../../content/banners";
import type { CareerPageView, CareerPosition } from "../../content/careers";
import type { Site } from "../../content/types";
import { Heading, Plain } from "../shared/Text";
import { Banner, Breadcrumbs, Cta, DiagonalButton } from "../shared/ui";
import styles from "./career.module.css";

export function CareerPage({ site, positions, banner, page }: { site: Site; positions: CareerPosition[]; banner: BannerView; page: CareerPageView }) {
  const { content, edit } = page;
  const listItems = (text: string) => text.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
  return <main>
    <Breadcrumbs items={[{ label: "Careers" }]} />
    <Banner title={banner.content.title} node="28352:1837" imageSrc={banner.content.image || undefined} edit={banner.edit.title} />
    <div className={`wide ${styles.body}`}>
      <section className={styles.intro}>
        <Heading value={content.intro_heading} edit={edit.intro_heading} />
        <Plain value={content.intro_text} edit={edit.intro_text} />
      </section>
      <section className={styles.section} aria-labelledby="career-culture">
        <Heading value={content.culture_heading} edit={edit.culture_heading} />
        <Plain value={content.culture_text} edit={edit.culture_text} />
        <div className={styles.benefits} {...edit.benefits}>
          {content.benefits.map((row, index) => <article data-fade key={index}><span>{String(index + 1).padStart(2, "0")}</span><h3>{row.title}</h3><p>{row.text}</p></article>)}
        </div>
      </section>
      <section className={styles.section} aria-labelledby="career-openings">
        <Heading value={content.openings_heading} edit={edit.openings_heading} />
        {positions.length ? <div className={styles.positions}>{positions.map((position) => <details data-fade key={position.id} className={styles.position} id={`position-${position.slug}`}>
          <summary><span><strong>{position.title}</strong><span className={styles.positionMeta}>{[position.department, position.location, position.employmentType].filter(Boolean).join(" · ")}</span></span><span className={styles.expand} aria-hidden="true">+</span></summary>
          <div className={styles.positionBody}>
            <p>{position.summary}</p>
            <h3>Job Description</h3><p className={styles.description}>{position.description}</p>
            <h3>Job Scope</h3><ul>{listItems(position.responsibilities).map((item, index) => <li key={index}>{item}</li>)}</ul>
            <h3>Requirements</h3><ul>{listItems(position.requirements).map((item, index) => <li key={index}>{item}</li>)}</ul>
            <p className={styles.closed}>Applications are currently closed.</p>
          </div>
        </details>)}</div> : <div className={styles.empty}><h3>{content.empty_title}</h3><p>{content.empty_text}</p></div>}
      </section>
      <section className={`${styles.section} ${styles.application}`} aria-labelledby="career-apply">
        <div><Heading value={content.apply_heading} edit={edit.apply_heading} /><Plain value={content.closed_text} edit={edit.closed_text} /></div>
        <form aria-label="Job application" aria-describedby="career-closed">
          <p id="career-closed" className={styles.closed}>Applications are currently closed.</p>
          <fieldset disabled>
            <legend>Application details</legend>
            <label>Position<select name="position" required defaultValue=""><option value="">Applications are closed</option>{positions.map((position) => <option key={position.id} value={position.slug}>{position.title}</option>)}</select></label>
            <label>Full name<input name="name" autoComplete="name" required /></label>
            <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
            <label>Phone number<input name="phone" type="tel" autoComplete="tel" required /></label>
            <label>Message<textarea name="message" rows={4} /></label>
            <label>Resume (required)<input name="resume" type="file" accept=".pdf,.doc,.docx" required /></label>
            <DiagonalButton disabled>Applications Closed</DiagonalButton>
          </fieldset>
        </form>
      </section>
    </div>
    <Cta site={site} />
  </main>;
}
