import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import styles from "./terms-note.module.css";

/** Sign-up consent line. The legal pages ship after the auth phase. */
export function TermsNote({ className }: { className?: string }) {
  return (
    <p className={cn(styles.terms, className)}>
      By creating an account, you agree to our{" "}
      <a className={styles.link} href={ROUTES.terms}>
        Terms of Service
      </a>{" "}
      and{" "}
      <a className={styles.link} href={ROUTES.privacy}>
        Privacy Policy
      </a>
      .
    </p>
  );
}
