import type { ElementType, ReactNode } from "react";
import type { EditAttr } from "../../content/defaults";
import { parseInline } from "../../content/format";

/** `*emphasis*`, `**bold**` and line breaks as elements. A function, not a component, so BlurHeading can split its words. */
export function inline(value: string): ReactNode[] {
  return value.split("\n").flatMap((line, row) => [
    ...(row ? [<br key={`br${row}`} />] : []),
    ...parseInline(line).map((piece, index) => {
      const Mark = piece.mark;
      return Mark ? <Mark key={`${row}-${index}`}>{piece.text}</Mark> : piece.text;
    }),
  ]);
}

/** The stored string, verbatim. In-page editing saves an element's plain text over the field. */
export function Raw({ value, edit, as: Tag = "span", className }: { value: string; edit: EditAttr; as?: ElementType; className?: string }) {
  return <Tag {...edit} className={className} style={{ whiteSpace: "pre-wrap" }}>{value}</Tag>;
}
