import type { Site } from "../../content/types";
import { Banner, Breadcrumbs, Cta } from "../shared/ui";
import { Heading, Plain } from "../shared/Text";
import type { PortfolioProps } from "./PortfolioRoot";
import styles from "./portfolio.module.css";
import { Img } from "../shared/Img";

export function PortfolioPage({ site, division, divisions, banner, bannerImage, heading, intro, title }: PortfolioProps & { site: Site }) {
  const { edit } = banner;
  return <main>
    <Breadcrumbs items={[{ label: "Portfolio", href: "/#projects" }, { label: division.title }]} />
    <Banner title={title} node="28352:1837" imageSrc={bannerImage || undefined} />
    <section className={`wide ${styles.portfolio}`}>
      <Heading value={heading} edit={edit.heading} />
      {/* Title and intro are stored with {Division} placeholders and shown filled, so saving the shown text would overwrite them: no in-page edit. */}
      <Plain value={intro} edit={{}} />
      <nav aria-label="Portfolio division" className={styles.filters}>
        {divisions.map((item) => <a key={item.slug} href={`/portfolio/${item.slug}`} aria-current={item.slug === division.slug ? "page" : undefined}>{item.title}</a>)}
      </nav>
      <div className={`${styles.grid} ${division.slug === "metal-doors-frames" ? styles.four : ""}`}>
        {division.projects.map((project) => <article data-fade key={project.id}>
          {project.image && <Img src={project.image} alt={project.alt} />}
          <div><h3>{project.title}</h3><p>{project.location}</p></div>
        </article>)}
      </div>
      {division.listed.length > 0 && <div className={styles.listed}>
        <h2>Other Successful Projects</h2>
        <table>
          <thead><tr><th scope="col">Project name</th><th scope="col">Year</th></tr></thead>
          {[...new Set(division.listed.map((project) => project.group))].map((group) => <tbody key={group}>
            <tr><th scope="rowgroup" colSpan={2}>{group}</th></tr>
            {division.listed.filter((project) => project.group === group).map((project) => <tr key={project.id}>
              <td>{project.title}</td><td>{project.year}</td>
            </tr>)}
          </tbody>)}
        </table>
      </div>}
    </section>
    <Cta site={site} />
  </main>;
}
