import Link from "next/link";
import { ShieldCheck, User } from "lucide-react";
import { ConnectedMark } from "@/components/brand/connected-mark";
import { FormAlert } from "@/components/forms/form-alert";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/routes";
import { BusyButton } from "../components/busy-button";
import { MembershipAlert } from "../components/membership-alert";
import { RoleBadge } from "../components/role-badge";
import { SideNote } from "../components/side-note";
import { ViewHeading } from "../components/view-heading";
import { INVITE, roleNote, signedInAs } from "../copy";
import { firstName, invitationDateLine, sentText } from "../format";
import shared from "../join-wedding.module.css";
import type { JoinState } from "../join-wedding-state";
import type { CurrentMembership, Invitation } from "../types";
import styles from "./invite-view.module.css";

type InviteViewProps = {
  invitation: Invitation;
  email: string;
  membership: CurrentMembership | null;
  /** Just left another wedding: confirm they can join now. */
  departed: boolean;
  accept: JoinState["accept"];
  onAccept: () => void;
  /** Where "Not now" leads. */
  notNowHref: string;
};

/** One invitation in full, with Accept, or guidance to leave a wedding first. */
export function InviteView({
  invitation,
  email,
  membership,
  departed,
  accept,
  onAccept,
  notNowHref,
}: InviteViewProps) {
  const { coupleLabel, inviterName, role, sentAt } = invitation;
  const dateLine = invitationDateLine(
    invitation.weddingDate,
    invitation.location,
  );
  const sent = sentAt && sentText(sentAt);

  return (
    <>
      {departed && accept !== "failed" && (
        <FormAlert
          className={styles.ready}
          alert={{ kind: "success", ...INVITE.ready }}
        />
      )}
      <ViewHeading
        kicker={INVITE.kicker}
        title={INVITE.title}
        accent={INVITE.accent}
      />

      <div className={styles.wedding}>
        <span className={styles.mark} aria-hidden="true">
          <ConnectedMark className={styles.markIcon} />
        </span>
        <div>
          <p className={styles.names}>{coupleLabel}</p>
          {dateLine && <p className={styles.date}>{dateLine}</p>}
        </div>
      </div>

      <div className={styles.details}>
        <p className={styles.row}>
          <User className={styles.rowIcon} aria-hidden="true" />
          <span>
            {INVITE.invitedBy} <b className={styles.strong}>{inviterName}</b>
            {sent && ` · ${sent}`}
          </span>
        </p>
        <div className={styles.row}>
          <ShieldCheck className={styles.rowIcon} aria-hidden="true" />
          <div className={styles.rowText}>
            <span className={styles.role}>
              {INVITE.yourRole} <RoleBadge role={role} />
            </span>
            <p className={styles.roleNote}>
              {roleNote(role, firstName(inviterName))}
            </p>
          </div>
        </div>
      </div>

      {membership && (
        <>
          <MembershipAlert membership={membership} />
          <SideNote>{INVITE.separate}</SideNote>
        </>
      )}

      <FormAlert
        className={styles.failed}
        iconStyle="circle"
        alert={
          accept === "failed"
            ? {
                kind: "error",
                title: INVITE.failedTitle,
                body: departed ? INVITE.failedBodyDeparted : INVITE.failedBody,
              }
            : null
        }
      />

      <div className={shared.actions}>
        <Button asChild variant="ghost" size="cta" className="flex-auto">
          <Link href={notNowHref}>{INVITE.notNow}</Link>
        </Button>
        {membership ? (
          <Button asChild size="cta" className="flex-auto">
            <Link href={ROUTES.accountSettings}>{INVITE.manage}</Link>
          </Button>
        ) : (
          <BusyButton
            pending={accept === "accepting"}
            pendingLabel={INVITE.accepting}
            onClick={onAccept}
            className="flex-auto"
          >
            {INVITE.accept}
          </BusyButton>
        )}
      </div>
      <p className={shared.footNote}>{signedInAs(email)}</p>
    </>
  );
}
