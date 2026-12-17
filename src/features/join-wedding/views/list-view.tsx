import { Mail } from "lucide-react";
import { InvitationCard } from "../components/invitation-card";
import { SideNote } from "../components/side-note";
import { ViewHeading } from "../components/view-heading";
import { LIST, listHeading, membershipNote, PAGE, sentToNote } from "../copy";
import type { CurrentMembership, Invitation } from "../types";
import styles from "./list-view.module.css";

type ListViewProps = {
  invitations: Invitation[];
  email: string;
  membership: CurrentMembership | null;
  onOpen: (invitation: Invitation) => void;
};

/** Every pending invitation for this email, each opened on its own. */
export function ListView({
  invitations,
  email,
  membership,
  onOpen,
}: ListViewProps) {
  const heading = listHeading(invitations.length);

  return (
    <>
      <ViewHeading kicker={PAGE.kicker} {...heading} lead={LIST.lead} />
      {membership && (
        <SideNote>{membershipNote(membership.coupleLabel)}</SideNote>
      )}
      <ul className={styles.list} aria-label={LIST.label}>
        {invitations.map((invitation) => (
          <InvitationCard
            key={invitation.id}
            invitation={invitation}
            onOpen={() => onOpen(invitation)}
          />
        ))}
      </ul>
      <p className={styles.sentTo}>
        <Mail className={styles.icon} aria-hidden="true" />
        {sentToNote(email)}
      </p>
    </>
  );
}
