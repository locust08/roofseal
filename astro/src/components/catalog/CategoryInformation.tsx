import type { CategoryEdit, InfoColumn } from "../../content/catalogue";
import { Copy, Heading, inline, isEditing, Raw } from "../shared/Text";
import styles from "./category-information.module.css";
import insulationStyles from "./insulation-information.module.css";
import { Img } from "../shared/Img";

/** Supporting columns under the product list. With an image it is the three-column insulation layout. */
export function CategoryInformation({ columns, image, insulation, edit }: { columns: InfoColumn[]; image: { src: string; alt: string } | null; insulation: boolean; edit: CategoryEdit }) {
  if (!columns.length) return null;
  const css = insulation ? insulationStyles : styles;
  const editing = isEditing(edit.info_columns);
  return <section className={css.information} aria-label={insulation ? "Roof insulation information" : "Additional product information"}>
    <div className={`narrow ${css.columns}`} {...edit.info_columns}>
      {columns.map((column, index) => <div key={index}>
        <Heading value={column.heading} edit={{}} />
        {column.body && <Copy value={column.body} edit={{}} />}
        {column.bullets.length > 0 && <ul>{column.bullets.map((bullet, i) => <li key={i}>{inline(bullet)}</li>)}</ul>}
        {column.contactAfter && <p><a href="/contact-us">Contact us</a> {editing ? <Raw value={column.contactAfter} edit={{}} /> : column.contactAfter}</p>}
      </div>)}
      {insulation && image && <Img src={image.src} alt={image.alt} />}
    </div>
  </section>;
}
