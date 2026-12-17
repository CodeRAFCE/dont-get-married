import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./help-text.module.css";

type HelpTextProps = {
  children: ReactNode;
  id?: string;
  /** `info` adds the small info icon used under whole steps. */
  tone?: "plain" | "info";
  className?: string;
};

/** Muted help line under a field or a step. */
export function HelpText({
  children,
  id,
  tone = "plain",
  className,
}: HelpTextProps) {
  return (
    <p id={id} className={cn(styles.help, className)}>
      {tone === "info" && <Info className={styles.icon} aria-hidden="true" />}
      <span>{children}</span>
    </p>
  );
}
