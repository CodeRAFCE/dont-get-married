import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import styles from "./empty-state.module.css";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  body: string;
  /** The one action that fills the empty space. */
  action: ReactNode;
};

/** Icon tile, a short title, one sentence and an action. */
export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: EmptyStateProps) {
  return (
    <div className={styles.empty}>
      <span className={styles.tile}>
        <Icon className={styles.icon} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <p className={styles.title}>{title}</p>
      <p className={styles.body}>{body}</p>
      {action}
    </div>
  );
}
