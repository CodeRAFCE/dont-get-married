import Link from "next/link";
import { cn } from "@/lib/utils";
import { SETUP } from "../copy";
import shared from "../dashboard.module.css";
import styles from "./setup-card.module.css";

/** "Set up your wedding": numbered first steps for a new wedding. */
export function SetupCard() {
  return (
    <section
      className={cn(shared.card, styles.setup)}
      aria-labelledby="setup-title"
    >
      <div className={styles.head}>
        <h2 className={shared.sectionTitle} id="setup-title">
          {SETUP.title}
        </h2>
        <p className={styles.hint}>{SETUP.hint}</p>
      </div>
      <ol className={styles.list}>
        {SETUP.steps.map((step, index) => (
          <li key={step.id}>
            <Link className={styles.step} href={step.href}>
              <span className={styles.number} aria-hidden="true">
                {index + 1}
              </span>
              <span>
                {step.title}
                <small className={styles.detail}>{step.detail}</small>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
