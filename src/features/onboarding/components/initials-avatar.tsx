import styles from "./initials-avatar.module.css";

/** Round initials badge; `self` is the signed-in organizer. */
export function InitialsAvatar({
  initials,
  tone = "other",
}: {
  initials: string;
  tone?: "self" | "other";
}) {
  return (
    <span className={styles.avatar} data-tone={tone} aria-hidden="true">
      {initials}
    </span>
  );
}
