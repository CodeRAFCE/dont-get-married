import { X } from "lucide-react";
import { InitialsAvatar } from "../components/initials-avatar";
import { StatusChip } from "../components/status-chip";
import { FAMILY, removeLabel } from "../copy";
import { initialsFromEmail } from "@/lib/initials";
import type { FamilyRow } from "../hooks/use-family-invites";
import styles from "./family-invite-list.module.css";

type FamilyInviteListProps = {
  rows: FamilyRow[];
  busy: boolean;
  onRemove: (id: number) => void;
};

/** Queued and sent family invitations, each with its status. */
export function FamilyInviteList({
  rows,
  busy,
  onRemove,
}: FamilyInviteListProps) {
  if (rows.length === 0) {
    return (
      <div className={styles.list}>
        <p className={styles.empty}>{FAMILY.empty}</p>
      </div>
    );
  }

  return (
    <ul className={styles.list} aria-label={FAMILY.listLabel}>
      {rows.map((row) => {
        const removable = row.status === "unsent" || row.status === "failed";
        return (
          <li key={row.id} className={styles.row}>
            <InitialsAvatar initials={initialsFromEmail(row.email)} />
            <div className={styles.text}>
              <b>{row.email}</b>
              <span>{FAMILY.role}</span>
            </div>
            <StatusChip status={row.status} />
            {removable && (
              <button
                type="button"
                className={styles.remove}
                aria-label={removeLabel(row.email)}
                disabled={busy}
                onClick={() => onRemove(row.id)}
              >
                <X aria-hidden="true" />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
