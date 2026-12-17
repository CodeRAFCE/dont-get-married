"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Check, Mail, TriangleAlert, type LucideIcon } from "lucide-react";
import shared from "../auth.module.css";
import { Spinner } from "@/components/forms/spinner";
import styles from "./status-panel.module.css";

export type StatusTone = "success" | "mail" | "warning" | "busy";

const icons: Record<Exclude<StatusTone, "busy">, LucideIcon> = {
  success: Check,
  mail: Mail,
  warning: TriangleAlert,
};

const roles: Record<StatusTone, "status" | "alert" | undefined> = {
  success: "status",
  busy: "status",
  warning: "alert",
  mail: undefined,
};

type StatusPanelProps = {
  tone: StatusTone;
  title: string;
  /** Description and actions shown under the heading. */
  children?: ReactNode;
};

/**
 * Full-panel outcome such as "Check your inbox." Focus moves to its heading
 * so keyboard and screen reader users land on the new content.
 */
export function StatusPanel({ tone, title, children }: StatusPanelProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const role = roles[tone];

  useEffect(() => {
    if (tone !== "busy") heading.current?.focus();
  }, [tone]);

  return (
    <div
      className={shared.rise}
      role={role}
      aria-live={role === "status" ? "polite" : undefined}
    >
      <div className={styles.badge} data-tone={tone}>
        {tone === "busy" ? (
          <Spinner className={styles.badgeIcon} />
        ) : (
          <StatusIcon tone={tone} />
        )}
      </div>
      <h1 ref={heading} tabIndex={-1} className={shared.title}>
        {title}
      </h1>
      {children}
    </div>
  );
}

function StatusIcon({ tone }: { tone: Exclude<StatusTone, "busy"> }) {
  const Icon = icons[tone];
  return <Icon className={styles.badgeIcon} aria-hidden="true" />;
}
