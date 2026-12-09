import { PortableText, type PortableTextComponents } from "@portabletext/react";
import { BlurHeading } from "../shared/BlurHeading";
import type { ResourceDetail } from "../../content/resources";

const components: PortableTextComponents = {
  block: {
    h1: ({ children }) => <BlurHeading as="h1">{children}</BlurHeading>,
    h2: ({ children }) => <BlurHeading>{children}</BlurHeading>,
  },
};

export function RichText({ value }: { value: ResourceDetail["content"] }) {
  return <PortableText value={value} components={components} />;
}
