import type { ReactNode } from "react";
import { Info } from "lucide-react";
import styles from "./side-note.module.css";

/** Quiet explanation with an info icon, such as how leaving and joining work. */
export function SideNote({ children }: { children: ReactNode }) {
  return (
    <p className={styles.note}>
      <Info className={styles.icon} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
