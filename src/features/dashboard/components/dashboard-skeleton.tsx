import { cn } from "@/lib/utils";
import { LOADING_LABEL } from "../copy";
import shared from "../dashboard.module.css";
import styles from "./dashboard-skeleton.module.css";

/**
 * Placeholder while the dashboard loads: the workspace's outline, a header
 * card and the events panel, shimmering.
 */
export function DashboardSkeleton() {
  return (
    <div className={styles.page} role="status" aria-busy="true">
      <span className="sr-only">{LOADING_LABEL}</span>
      <div className={styles.sidebar} aria-hidden="true" />
      <div className={styles.main} aria-hidden="true">
        <div className={styles.topbar} />
        <div className={cn(shared.dashboard, styles.content)}>
          <div className={cn(shared.card, styles.header)}>
            <div className={styles.lines}>
              <span className={cn(styles.bar, styles.short)} />
              <span className={cn(styles.bar, styles.name)} />
              <span className={cn(styles.bar, styles.medium)} />
            </div>
            <span className={cn(styles.bar, styles.count)} />
          </div>
          <div className={cn(shared.card, styles.panel)}>
            <span className={cn(styles.bar, styles.short)} />
            <span className={cn(styles.bar, styles.block)} />
            <span className={cn(styles.bar, styles.block)} />
            <span className={cn(styles.bar, styles.block)} />
          </div>
        </div>
      </div>
    </div>
  );
}
