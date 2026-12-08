import { Eye } from "lucide-react";
import type { StepNumber } from "../constants";
import { PREVIEW } from "../copy";
import type { WeddingDetails } from "../types";
import { IdentityCard } from "./identity-card";
import { OrganisersPreview } from "./organisers-preview";
import styles from "./workspace-preview.module.css";

type WorkspacePreviewProps = {
  step: StepNumber;
  details: WeddingDetails;
  coverUrl?: string;
  today: string;
  selfInitials: string;
  partnerEmail: string | null;
  familyEmails: string[];
};

/** Side panel that previews the dashboard header as the user fills it in. */
export function WorkspacePreview(props: WorkspacePreviewProps) {
  return (
    <aside
      className={styles.aside}
      aria-label="Preview of your wedding workspace"
    >
      <div className={styles.inner}>
        <div className={styles.label}>
          <Eye aria-hidden="true" />
          {PREVIEW.label}
        </div>
        <IdentityCard
          details={props.details}
          coverUrl={props.coverUrl}
          today={props.today}
        />
        {props.step >= 3 && (
          <OrganisersPreview
            selfInitials={props.selfInitials}
            partnerEmail={props.partnerEmail}
            familyEmails={props.familyEmails}
          />
        )}
        <p className={styles.note}>{PREVIEW.notes[props.step]}</p>
      </div>
    </aside>
  );
}
