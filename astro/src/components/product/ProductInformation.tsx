import type { ProductEdit, ProductView } from "../../content/catalogue";
import type { ProductApplication } from "../../lib/application";
import { BlurHeading } from "../shared/BlurHeading";
import { Copy, Heading, Plain } from "../shared/Text";
import styles from "./product-information.module.css";
import { Img } from "../shared/Img";

export function ProductInformation({ more, application, edit }: { more: ProductView["more"]; application: ProductApplication | null; edit: ProductEdit }) {
  if (application) return <section className={`narrow ${styles.information}`} aria-label="More Information">
    <div className={styles.label}>More Information</div>
    <div className={styles.body}>
      <BlurHeading>Application</BlurHeading>
      <Img className={styles.applicationImage} src={application.image} alt={application.imageAlt} width={application.imageWidth} height={application.imageHeight} />
      <div className={styles.tableScroll} role="region" aria-label="Fastener application table" tabIndex={0}>
        <table className={styles.applicationTable}>
          <caption className={styles.tableCaption}>Fastener application and model selection</caption>
          <thead><tr>{application.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
          <tbody>{application.rows.map((row, index) => <tr key={index}>
            {row.map((cell, column) => {
              if (column !== 0 || application.columns[0] !== "Application") return <td key={column}>{cell}</td>;
              if (index > 0 && application.rows[index - 1][0] === cell) return null;
              let rowSpan = 1;
              while (application.rows[index + rowSpan]?.[0] === cell) rowSpan++;
              return <th key={column} scope="rowgroup" rowSpan={rowSpan}>{cell}</th>;
            })}
          </tr>)}</tbody>
        </table>
      </div>
    </div>
  </section>;
  if (!more) return null;
  return <section className={`narrow ${styles.information}`} aria-label="More Information">
    <div className={styles.label}>More Information</div>
    <div className={styles.body}>
      <Heading value={more.title} edit={edit.more_title} />
      <Copy value={more.body} edit={edit.more_body} />
      <p><a href="/contact-us">Contact us</a> <Plain as="span" value={more.contactAfter} edit={edit.more_contact_after} /></p>
    </div>
  </section>;
}
