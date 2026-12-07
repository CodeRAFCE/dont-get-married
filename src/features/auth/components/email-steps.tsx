import type { EmailStep } from "../copy";
import styles from "./email-steps.module.css";

/** Numbered instructions for an email we just sent. */
export function EmailSteps({ steps }: { steps: EmailStep[] }) {
  return (
    <ol className={styles.steps}>
      {steps.map(({ before, strong, after }) => (
        <li key={before + (strong ?? "")} className={styles.step}>
          <span>
            {before}
            {strong && <b>{strong}</b>}
            {after}
          </span>
        </li>
      ))}
    </ol>
  );
}
