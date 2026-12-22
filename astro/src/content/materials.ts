import { loadBanner } from "./banners";
import { splitMaterialContent } from "./material-content";
import { loadResource } from "./resources";

/** Null when the BlueScope resource is not visible: the page is then a 404, as on the live site. */
export async function loadMaterials() {
  const [found, banner] = await Promise.all([loadResource("bluescope-materials"), loadBanner("bluescope")]);
  if (!found) return null;
  const { resource } = found;
  const { introduction, sections } = splitMaterialContent(resource.content);
  return {
    banner,
    excerpt: resource.excerpt,
    materials: resource.materials,
    introduction,
    sections,
    panel: found.panel ?? banner.panel,
    seo: { title: found.seo.title, description: found.seo.description },
  };
}
export type MaterialsView = NonNullable<Awaited<ReturnType<typeof loadMaterials>>>;
