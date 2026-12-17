import { InitialsAvatar } from "../components/initials-avatar";
import { RoleChip } from "../components/role-chip";
import { PREVIEW } from "../copy";
import { initialsFromEmail } from "@/lib/initials";
import styles from "./organisers-preview.module.css";

type OrganisersPreviewProps = {
  selfInitials: string;
  partnerEmail: string | null;
  familyEmails: string[];
};

/** Who organises the wedding so far: you, then pending invitations. */
export function OrganisersPreview({
  selfInitials,
  partnerEmail,
  familyEmails,
}: OrganisersPreviewProps) {
  return (
    <div className={styles.card}>
      <div className={styles.heading}>{PREVIEW.organisers}</div>
      <div className={styles.row}>
        <InitialsAvatar initials={selfInitials} tone="self" />
        <div className={styles.text}>
          <b>{PREVIEW.you}</b>
          <span>{PREVIEW.youLine}</span>
        </div>
        <RoleChip label={PREVIEW.admin} tone="role" />
      </div>
      {partnerEmail && (
        <div className={styles.row}>
          <InitialsAvatar initials={initialsFromEmail(partnerEmail)} />
          <div className={styles.text}>
            <b>{partnerEmail}</b>
            <span>{PREVIEW.invitedLine}</span>
          </div>
          <RoleChip label={PREVIEW.admin} tone="role" />
        </div>
      )}
      {familyEmails.map((email) => (
        <div key={email} className={styles.row}>
          <InitialsAvatar initials={initialsFromEmail(email)} />
          <div className={styles.text}>
            <b>{email}</b>
            <span>{PREVIEW.invitedLine}</span>
          </div>
          <RoleChip label={PREVIEW.manager} tone="wait" />
        </div>
      ))}
    </div>
  );
}
