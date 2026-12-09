import { bannerFor, blogCategories, resourceHref, type BlogCategory, type ResourceView } from "../../content/resource-links";
import type { Site } from "../../content/types";
import { asset } from "../shared/assets";
import { BlurHeading } from "../shared/BlurHeading";
import { Banner, Breadcrumbs, Cta } from "../shared/ui";
import styles from "./resources.module.css";

function cardExcerpt(value: string) {
  return value.length <= 180 ? value : `${value.slice(0, 177).replace(/\s+\S*$/, "")}…`;
}

export type BlogListingProps = { category?: BlogCategory; posts: ResourceView[] };

export function BlogListing({ site, category, posts }: BlogListingProps & { site: Site }) {
  const title = blogCategories.find((item) => item.value === category)?.label || "Blogs";
  return <main>
    <Breadcrumbs items={[{ label: "Resources", href: "/resources" }, ...(category ? [{ label: "Blogs", href: "/blogs" }] : []), { label: title }]} />
    <Banner title={title} node="28352:1837" imageSrc={bannerFor(title)} />
    <section className={styles.body}>
      <div className={styles.intro}><BlurHeading>{category ? title : "Ideas, Updates & Events"}</BlurHeading><p>Explore roofing articles, company news and event information from Roofseal.</p></div>
      <div className={`wide ${styles.blogLayout}`}>
        <aside className={styles.sidebar}><BlurHeading>Categories</BlurHeading><nav aria-label="Blog categories">
          <a href="/blogs" aria-current={!category ? "page" : undefined}>All Posts</a>
          {blogCategories.map((item) => <a key={item.value} href={item.href} aria-current={category === item.value ? "page" : undefined}>{item.label}</a>)}
        </nav></aside>
        <div>
          <div className={styles.posts}>
            {posts.map((post) => <a data-fade key={post.id} href={resourceHref(post)} className={styles.card}>
              <img src={post.cover || asset("28352:1837", "imgSectionBackground")} alt={post.title} />
              <div className={styles.cardBody}><p className={styles.eyebrow}>{blogCategories.find((item) => item.value === post.category)?.label || "Articles"}</p><h3>{post.title}</h3>{post.excerpt && <p>{cardExcerpt(post.excerpt)}</p>}</div>
            </a>)}
          </div>
          {!posts.length && <p className={styles.empty}>{category === "event" ? "Confirmed event announcements will appear here when available." : "Updates will appear here once published."}</p>}
        </div>
      </div>
    </section><Cta site={site} />
  </main>;
}
