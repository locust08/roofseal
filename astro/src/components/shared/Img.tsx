import type { ImgHTMLAttributes } from "react";
import { picture } from "../../lib/images";

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  src: string;
  /** The picture the page opens with: loaded first, never lazily. */
  priority?: boolean;
};

/** Every content picture: resized where it can be, and left for later unless it opens the page. */
export function Img({ src, priority, sizes, ...rest }: Props) {
  return (
    <img
      {...rest}
      {...picture(src, sizes)}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding={priority ? undefined : "async"}
    />
  );
}
