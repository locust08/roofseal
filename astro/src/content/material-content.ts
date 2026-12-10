type Block = { _type?: string; style?: string; children?: Array<{ text?: string }> };

/** The three steel ranges, in tab order. Their colour charts stay in code. */
export const materialTabs = [
  { id: "colorbond", label: "Clean COLORBOND®", image: "/api/media/file/aeddca06ea1e-colorbond-colors-scaled.jpg", alt: "Clean COLORBOND steel colour chart and product information" },
  { id: "primamaju", label: "PRIMAMAJU®", image: "/api/media/file/9b204b3d2050-Primamaju-colours-scaled.jpg", alt: "PRIMAMAJU steel colour chart and product information" },
  { id: "zacs", label: "BlueScope ZACS®", image: "/api/media/file/076b3a1a2d20-zacs-colors-scaled.jpg", alt: "BlueScope ZACS steel colour chart and product information" },
] as const;

const blockText = (block: Block) => (block.children ?? []).map((child) => child.text ?? "").join("");
const isHeading = (block: Block) => block._type === "block" && /^h[1-6]$/.test(block.style ?? "");

/**
 * Keeps the published text intact and groups it under its steel headings: what comes before the first
 * heading that names a range is the introduction, and every block after one belongs to that range
 * until the next such heading.
 */
export function splitMaterialContent<T extends Block>(blocks: T[]) {
  const introduction: T[] = [];
  const sections: Record<string, T[]> = Object.fromEntries(materialTabs.map(({ id }) => [id, []]));
  let active: string | undefined;
  for (const block of blocks) {
    if (isHeading(block)) {
      const heading = blockText(block).toUpperCase();
      const tab = materialTabs.find(({ id }) => heading.includes(id.toUpperCase()));
      if (tab) active = tab.id;
    }
    (active ? sections[active] : introduction).push(block);
  }
  return { introduction, sections: materialTabs.map((tab) => ({ ...tab, content: sections[tab.id] })) };
}
