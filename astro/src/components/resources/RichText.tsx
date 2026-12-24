import { PortableText, type PortableTextComponents } from "@portabletext/react";
import { BlurHeading } from "../shared/BlurHeading";
import type { ResourceDetail } from "../../content/resources";
import { Img } from "../shared/Img";

type Picture = { _key?: string; asset?: { _ref?: string; url?: string }; alt?: string; caption?: string };

function Figure({ value }: { value: Picture }) {
  const src = value.asset?.url || (value.asset?._ref ? `/_emdash/api/media/file/${value.asset._ref}` : "");
  if (!src) return null;
  return <figure>
    <Img src={src} alt={value.alt || ""} style={{ maxWidth: "100%", height: "auto" }} />
    {value.caption && <figcaption>{value.caption}</figcaption>}
  </figure>;
}

const components: PortableTextComponents = {
  types: {
    image: ({ value }) => <Figure value={value} />,
    gallery: ({ value }) => <>{(value.images as Picture[] | undefined)?.map((image, i) => <Figure key={image._key ?? i} value={image} />)}</>,
  },
  block: {
    h1: ({ children }) => <BlurHeading as="h1">{children}</BlurHeading>,
    h2: ({ children }) => <BlurHeading>{children}</BlurHeading>,
  },
};

export function RichText({ value }: { value: ResourceDetail["content"] }) {
  return <PortableText value={value} components={components} />;
}
