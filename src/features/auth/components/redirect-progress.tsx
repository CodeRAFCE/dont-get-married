import Link from "next/link";
import shared from "../auth.module.css";
import styles from "./redirect-progress.module.css";

/** Indeterminate bar plus a manual link while a success screen redirects. */
export function RedirectProgress({ href }: { href: string }) {
  return (
    <>
      <div className={styles.track} aria-hidden="true">
        <span className={styles.bar} />
      </div>
      <Link className={shared.textLink} href={href}>
        Continue if nothing happens
      </Link>
    </>
  );
}
