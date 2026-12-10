import { useEffect, useState } from "react";
import type { Site } from "../../content/types";
import { SectionTitle, Icon } from "./ui";
import styles from "./testimonials.module.css";

const INTERVAL = 6000;

/** The same testimonials on the home and about pages; edited in Site settings. */
export function Testimonials({ site }: { site: Site }) {
  const { testimonials, testimonials_heading, testimonials_text } = site.settings;
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const count = testimonials.length;
  const step = (by: number) => setActive((index) => (index + by + count) % count);

  // Stops under the pointer or keyboard focus, and for visitors who ask for less motion.
  useEffect(() => {
    if (held || count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setActive((index) => (index + 1) % count), INTERVAL);
    return () => window.clearTimeout(timer);
  }, [active, held, count]);

  if (!count) return null;
  return (
    <section className={styles.testimonials} aria-roledescription="carousel" aria-label={testimonials_heading}
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <SectionTitle description={<span {...site.edit.testimonials_text}>{testimonials_text}</span>}>
        {testimonials_heading}
      </SectionTitle>
      <div className={styles.stage} {...site.edit.testimonials}>
        {count > 1 && <button type="button" className={styles.arrow} aria-label="Previous testimonial" onClick={() => step(-1)}><Icon name="chevron-left" /></button>}
        <div className={styles.slides}>
          {testimonials.map((item, index) => <figure key={index} data-active={index === active} aria-hidden={index !== active}>
            <blockquote>“{item.text}”</blockquote>
            <figcaption>{item.name}</figcaption>
          </figure>)}
        </div>
        {count > 1 && <button type="button" className={styles.arrow} aria-label="Next testimonial" onClick={() => step(1)}><Icon name="chevron-right" /></button>}
      </div>
      {count > 1 && <div className={styles.dots}>
        {testimonials.map((item, index) => <button key={index} type="button" aria-label={`Show testimonial from ${item.name}`} aria-current={index === active} onClick={() => setActive(index)} />)}
      </div>}
    </section>
  );
}
