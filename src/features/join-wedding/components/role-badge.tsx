import type { OrganizerRole } from "@/features/wedding/constants";
import { ROLE_LABELS } from "../copy";
import styles from "./role-badge.module.css";

/** The invited role: blush for Manager, charcoal for Admin. */
export function RoleBadge({ role }: { role: OrganizerRole }) {
  return (
    <span className={styles.badge} data-role={role}>
      {ROLE_LABELS[role]}
    </span>
  );
}
