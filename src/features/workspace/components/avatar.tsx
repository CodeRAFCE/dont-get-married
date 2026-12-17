import { cn } from "@/lib/utils";
import { initialsFromName } from "@/lib/initials";
import type { OrganizerRole } from "../types";
import styles from "./avatar.module.css";

type AvatarProps = {
  fullName: string;
  /** Admins are blush, managers dark, as in the dashboard design. */
  role: OrganizerRole;
  size?: "sm" | "md";
  className?: string;
};

/** Round initials badge for an organizer. Decorative: the name is nearby. */
export function Avatar({
  fullName,
  role,
  size = "sm",
  className,
}: AvatarProps) {
  return (
    <span
      className={cn(styles.avatar, className)}
      data-role={role}
      data-size={size}
      aria-hidden="true"
    >
      {initialsFromName(fullName)}
    </span>
  );
}
