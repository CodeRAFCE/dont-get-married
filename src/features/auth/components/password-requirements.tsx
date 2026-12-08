import { Check, X } from "lucide-react";
import { PASSWORD_REQUIREMENTS } from "../validation";
import styles from "./password-requirements.module.css";

type PasswordRequirementsProps = {
  id: string;
  password: string;
  /** After a failed submit, unmet rules turn red instead of staying neutral. */
  showUnmet: boolean;
};

/** Live checklist of the password rules, linked to its input as a hint. */
export function PasswordRequirements({
  id,
  password,
  showUnmet,
}: PasswordRequirementsProps) {
  return (
    <ul id={id} className={styles.list} aria-label="Password requirements">
      {PASSWORD_REQUIREMENTS.map(({ id: ruleId, label, isMet }) => {
        const met = isMet(password);
        const state = met ? "met" : showUnmet ? "unmet" : "pending";
        return (
          <li key={ruleId} className={styles.item} data-state={state}>
            {state === "met" && (
              <Check className={styles.icon} aria-hidden="true" />
            )}
            {state === "unmet" && (
              <X className={styles.icon} aria-hidden="true" />
            )}
            {state === "pending" && (
              <span className={styles.dot} aria-hidden="true" />
            )}
            <span>
              {label}
              <span className="sr-only">{met ? " (met)" : " (not met)"}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
