import { ORGANIZER_INVITATIONS_AVAILABLE } from "@/features/wedding/constants";
import Link from "next/link";
import { ArrowRight, Mail, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/routes";
import { inviteHintBody, inviteHintTitle, JOIN_HINT } from "../copy";
import type { PendingInvitation } from "../types";
import styles from "./join-hint.module.css";

type JoinHintProps =
  { variant: "generic" } | { variant: "invite"; invitation: PendingInvitation };

/**
 * Step 1's note about joining instead of creating: a link to the Join a
 * wedding flow, or a highlighted card when an invitation is pending.
 */
export function JoinHint(props: JoinHintProps) {
  if (props.variant === "generic") {
    return (
      <aside className={styles.hint} aria-label={JOIN_HINT.label}>
        <span className={styles.icon}>
          <Users aria-hidden="true" />
        </span>
        <div className={styles.text}>
          <b>{JOIN_HINT.title}</b>
          {JOIN_HINT.body}
        </div>
        {ORGANIZER_INVITATIONS_AVAILABLE && (
          <Link className={styles.link} href={ROUTES.joinWedding}>
            {JOIN_HINT.action}
            <ArrowRight aria-hidden="true" />
          </Link>
        )}
      </aside>
    );
  }

  const { invitation } = props;
  return (
    <aside
      className={styles.hint}
      data-variant="invite"
      aria-label={JOIN_HINT.inviteLabel}
    >
      <span className={styles.icon}>
        <Mail aria-hidden="true" />
      </span>
      <div className={styles.text}>
        <b>{inviteHintTitle(invitation.coupleLabel)}</b>
        {inviteHintBody(invitation.inviterName, invitation.role)}
      </div>
      {ORGANIZER_INVITATIONS_AVAILABLE && (
        <Button asChild size="md" className={styles.button}>
          <Link
            href={`${ROUTES.joinWedding}?invite=${encodeURIComponent(invitation.id)}`}
          >
            {JOIN_HINT.inviteAction}
          </Link>
        </Button>
      )}
    </aside>
  );
}
