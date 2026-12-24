import type { BannerView } from "../../content/banners";
import { blogCategories, resourceHref, type BlogCategory, type ResourceView } from "../../content/resource-links";
import type { Site } from "../../content/types";
import { asset } from "../shared/assets";
import { BlurHeading } from "../shared/BlurHeading";
import { Heading, Plain } from "../shared/Text";
import { Banner, Breadcrumbs, Cta } from "../shared/ui";
import styles from "./resources.module.css";
import { thumb } from "../../lib/thumb";
import { Img } from "../shared/Img";

function cardExcerpt(value: string) {
  return value.length <= 180 ? value : `${value.slice(0, 177).replace(/\s+\S*$/, "")}…`;
}

export type BlogListingProps = { category?: BlogCategory; posts: ResourceView[]; banner: BannerView };

export function BlogListing({ site, category, posts, banner }: BlogListingProps & { site: Site }) {
  const { content, edit } = banner;
  const title = blogCategories.find((item) => item.value === category)?.label || "Blogs";
  return <main>
    <Breadcrumbs items={[{ label: "Resources", href: "/resources" }, ...(category ? [{ label: "Blogs", href: "/blogs" }] : []), { label: title }]} />
    <Banner title={content.title} node="28352:1837" imageSrc={content.image || undefined} edit={edit.title} />
    <section className={styles.body}>
      <div className={styles.intro}><Heading value={content.heading} edit={edit.heading} /><Plain value={content.intro} edit={edit.intro} /></div>
      <div className={`wide ${styles.blogLayout}`}>
        <aside className={styles.sidebar}><BlurHeading>Categories</BlurHeading><nav aria-label="Blog categories">
          <a href="/blogs" aria-current={!category ? "page" : undefined}>All Posts</a>
          {blogCategories.map((item) => <a key={item.value} href={item.href} aria-current={category === item.value ? "page" : undefined}>{item.label}</a>)}
        </nav></aside>
        <div>
          <div className={styles.posts}>
            {posts.map((post) => <a data-fade key={post.id} href={resourceHref(post)} className={styles.card}>
              <Img src={post.cover ? thumb(post.cover, 640) : asset("28352:1837", "imgSectionBackground")} alt={post.title} />
              <div className={styles.cardBody}><p className={styles.eyebrow}>{blogCategories.find((item) => item.value === post.category)?.label || "Articles"}</p><h3>{post.title}</h3>{post.excerpt && <p>{cardExcerpt(post.excerpt)}</p>}</div>
            </a>)}
          </div>
          {!posts.length && <p className={styles.empty}>{category === "event" ? "Confirmed event announcements will appear here when available." : "Updates will appear here once published."}</p>}
        </div>
      </div>
    </section><Cta site={site} />
  </main>;
}
