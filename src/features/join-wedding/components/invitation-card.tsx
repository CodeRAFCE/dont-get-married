import { Calendar, MapPin } from "lucide-react";
import { ConnectedMark } from "@/components/brand/connected-mark";
import { Button } from "@/components/ui/button";
import { formatLongDate } from "@/lib/dates";
import { LIST, viewInvitationLabel } from "../copy";
import { sentText } from "../format";
import type { Invitation } from "../types";
import { RoleBadge } from "./role-badge";
import styles from "./invitation-card.module.css";

type InvitationCardProps = {
  invitation: Invitation;
  onOpen: () => void;
};

/** One pending invitation in the list, opened by its button. */
export function InvitationCard({ invitation, onOpen }: InvitationCardProps) {
  const { coupleLabel, weddingDate, location, inviterName, sentAt, role } =
    invitation;
  const sent = sentAt && sentText(sentAt);

  return (
    <li className={styles.card}>
      <span className={styles.mark} aria-hidden="true">
        <ConnectedMark className={styles.markIcon} />
      </span>
      <div className={styles.text}>
        <p className={styles.names}>{coupleLabel}</p>
        {(weddingDate || location) && (
          <p className={styles.meta}>
            {weddingDate && (
              <span className={styles.metaItem}>
                <Calendar className={styles.metaIcon} aria-hidden="true" />
                {formatLongDate(weddingDate)}
              </span>
            )}
            {location && (
              <span className={styles.metaItem}>
                <MapPin className={styles.metaIcon} aria-hidden="true" />
                {location}
              </span>
            )}
          </p>
        )}
        <p className={styles.by}>
          <span>
            Invited by <b className={styles.inviter}>{inviterName}</b>
            {sent && ` · ${sent}`}
          </span>
          <RoleBadge role={role} />
        </p>
      </div>
      <Button
        variant="outline"
        size="md"
        className={styles.button}
        onClick={onOpen}
        aria-label={viewInvitationLabel(coupleLabel)}
      >
        {LIST.view}
      </Button>
    </li>
  );
}
