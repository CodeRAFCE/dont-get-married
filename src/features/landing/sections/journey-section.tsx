import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { journeySteps } from "../journey";
import shared from "../landing.module.css";
import styles from "./journey-section.module.css";

/** Four cards linking to the Plan, Invite, Celebrate and Remember stories. */
export function JourneySection() {
  return (
    <section
      id="journey"
      tabIndex={-1}
      className={styles.section}
      aria-labelledby="journey-title"
    >
      <div className={shared.wrap}>
        <h2
          id="journey-title"
          className={cn(shared.sectionTitle, styles.title)}
        >
          From the first list to the <em>last photograph</em>, in one shared
          space.
        </h2>
        <ol className={styles.grid}>
          {journeySteps.map(({ id, title, summary }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className={cn(styles.card, shared.lift)}
                aria-labelledby={`journey-${id}`}
              >
                <span className={styles.cardTitle} id={`journey-${id}`}>
                  {title}
                  <ArrowRight size={18} aria-hidden="true" />
                </span>
                <p>{summary}</p>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
