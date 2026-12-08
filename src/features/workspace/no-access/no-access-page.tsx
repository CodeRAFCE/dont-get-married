import Link from "next/link";
import { ConnectedMark } from "@/components/brand/connected-mark";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/routes";
import { NO_ACCESS } from "../copy";
import { NoAccessSignOut } from "./no-access-sign-out";
import styles from "./no-access-page.module.css";

/** Shown instead of the workspace when this account's membership was removed. */
export function NoAccessPage() {
  return (
    <main className={styles.page}>
      <div className={styles.card} role="alert">
        <ConnectedMark className={styles.mark} strokeWidth={3} />
        <h1 className={styles.title}>{NO_ACCESS.title}</h1>
        <p className={styles.body}>{NO_ACCESS.body}</p>
        <div className={styles.actions}>
          <NoAccessSignOut />
          <Button asChild variant="outline" size="md">
            <Link href={ROUTES.home}>{NO_ACCESS.home}</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
