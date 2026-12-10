import type { ElementType, ReactNode } from "react";
import type { EditAttr } from "../../content/defaults";
import { paragraphs, parseInline } from "../../content/format";
import { BlurHeading } from "./BlurHeading";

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
export function Raw({ value, edit, as: Tag = "span", className, id }: { value: string; edit: EditAttr; as?: ElementType; className?: string; id?: string }) {
  return <Tag {...edit} id={id} className={className} style={{ whiteSpace: "pre-wrap" }}>{value}</Tag>;
}

export const isEditing = (edit: EditAttr) => !!edit["data-emdash-ref"];

/** A heading: animated and highlighted for visitors, the stored string while editing. */
export function Heading({ value, edit, as = "h2", id }: { value: string; edit: EditAttr; as?: "h1" | "h2"; id?: string }) {
  return isEditing(edit) ? <Raw as={as} value={value} edit={edit} id={id} /> : <BlurHeading as={as} id={id}>{inline(value)}</BlurHeading>;
}

/** An unformatted text field. */
export function Plain({ value, edit, as: Tag = "p", className }: { value: string; edit: EditAttr; as?: ElementType; className?: string }) {
  return isEditing(edit) ? <Raw as={Tag} value={value} edit={edit} className={className} /> : <Tag className={className} style={{ whiteSpace: "pre-line" }}>{value}</Tag>;
}

/** Copy with bold words and blank-line paragraphs. While editing it is one paragraph holding the stored string. */
export function Copy({ value, edit }: { value: string; edit: EditAttr }) {
  return isEditing(edit)
    ? <Raw as="p" value={value} edit={edit} />
    : <>{paragraphs(value).map((part, index) => <p key={index}>{inline(part)}</p>)}</>;
}

/** A smaller heading with highlighted words, not animated. */
export function Title({ value, edit, as: Tag = "h3" }: { value: string; edit: EditAttr; as?: "h3" | "h4" }) {
  return isEditing(edit) ? <Raw as={Tag} value={value} edit={edit} /> : <Tag>{inline(value)}</Tag>;
}
