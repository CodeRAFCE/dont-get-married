import type { LucideIcon } from "lucide-react";
import styles from "./state-icon.module.css";

type StateIconProps = {
  icon: LucideIcon;
  tone: "info" | "success" | "warning" | "error";
};

/** Rounded tile with an icon above a screen's heading. */
export function StateIcon({ icon: Icon, tone }: StateIconProps) {
  return (
    <span className={styles.tile} data-tone={tone}>
      <Icon className={styles.icon} aria-hidden="true" />
    </span>
  );
}
