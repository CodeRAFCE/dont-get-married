import { CircleAlert, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LOAD_ERROR } from "../copy";
import styles from "./dashboard-error.module.css";

type DashboardErrorProps = {
  /** Server log id for the failure, when Next.js provides one. */
  digest?: string;
  onRetry: () => void;
};

/** "We couldn't load your dashboard", with Try again. */
export function DashboardError({ digest, onRetry }: DashboardErrorProps) {
  return (
    <main className={styles.page}>
      <div className={styles.message} role="alert">
        <span className={styles.tile}>
          <CircleAlert className={styles.icon} aria-hidden="true" />
        </span>
        <h1 className={styles.title}>{LOAD_ERROR.title}</h1>
        <p className={styles.body}>{LOAD_ERROR.body}</p>
        {digest && (
          <code className={styles.reference}>
            {LOAD_ERROR.reference(digest)}
          </code>
        )}
        <Button size="md" className="px-4" onClick={onRetry}>
          <RefreshCw aria-hidden="true" />
          {LOAD_ERROR.retry}
        </Button>
      </div>
    </main>
  );
}
