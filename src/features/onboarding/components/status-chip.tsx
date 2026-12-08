import { Check, CircleAlert, Clock, X } from "lucide-react";
import { Spinner } from "@/components/forms/spinner";
import { CHIPS } from "../copy";
import type { InviteStatus } from "../types";
import styles from "./status-chip.module.css";

const TONES: Record<InviteStatus, "wait" | "ok" | "bad" | "warn"> = {
  unsent: "wait",
  sending: "wait",
  awaiting: "wait",
  sent: "ok",
  failed: "bad",
  duplicate: "warn",
};

const ICONS = {
  sent: Check,
  failed: X,
  duplicate: CircleAlert,
  awaiting: Clock,
};

/** Invitation status as text plus an icon, never colour alone. */
export function StatusChip({ status }: { status: InviteStatus }) {
  const Icon = status in ICONS ? ICONS[status as keyof typeof ICONS] : null;
  return (
    <span className={styles.chip} data-tone={TONES[status]}>
      {status === "sending" && <Spinner className={styles.icon} />}
      {Icon && <Icon className={styles.icon} aria-hidden="true" />}
      {CHIPS[status]}
    </span>
  );
}
