import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import styles from "./form-note.module.css";

/** Boxed explanation above an invite form, such as what a role can do. */
export function FormNote({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <div className={styles.note}>
      <Icon className={styles.icon} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}
