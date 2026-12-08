import { cn } from "@/lib/utils";
import styles from "./role-chip.module.css";

/** Organizer role label: blush for Admin, warm grey for a pending Manager. */
export function RoleChip({
  label,
  tone,
}: {
  label: string;
  tone: "role" | "wait";
}) {
  return (
    <span className={cn(styles.chip)} data-tone={tone}>
      {label}
    </span>
  );
}
