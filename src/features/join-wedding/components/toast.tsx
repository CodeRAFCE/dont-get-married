import { Check } from "lucide-react";
import styles from "./toast.module.css";

/**
 * Brief confirmation at the bottom of the screen. The live region stays
 * mounted so screen readers announce each new message.
 */
export function Toast({ message }: { message: string | null }) {
  return (
    <div role="status" aria-live="polite">
      {message && (
        <div className={styles.toast}>
          <Check className={styles.icon} strokeWidth={2.5} aria-hidden="true" />
          <span>{message}</span>
        </div>
      )}
    </div>
  );
}
