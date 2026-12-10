import Link from "next/link";
import { Clock, Mail } from "lucide-react";
import { FormAlert } from "@/components/forms/form-alert";
import { ROUTES } from "@/lib/routes";
import { BusyButton } from "../components/busy-button";
import { CopyEmailButton } from "../components/copy-email-button";
import { SideNote } from "../components/side-note";
import { StateIcon } from "../components/state-icon";
import { ViewHeading } from "../components/view-heading";
import { membershipNote, PAGE, WAITING } from "../copy";
import shared from "../join-wedding.module.css";
import type { JoinState } from "../join-wedding-state";
import type { CurrentMembership } from "../types";
import styles from "./waiting-view.module.css";

type WaitingViewProps = {
  email: string;
  membership: CurrentMembership | null;
  check: JoinState["check"];
  onCheck: () => void;
  /** Offer "Create a wedding": not from settings, and not for a member. */
  canCreate: boolean;
  onToast: (text: string) => void;
};

/** No invitations yet: how to get one, and "Check for invitations". */
export function WaitingView({
  email,
  membership,
  check,
  onCheck,
  canCreate,
  onToast,
}: WaitingViewProps) {
  return (
    <>
      <StateIcon icon={Mail} tone="info" />
      <ViewHeading
        kicker={PAGE.kicker}
        title={WAITING.title}
        accent={WAITING.accent}
        lead={WAITING.lead}
      />
      {membership && (
        <SideNote>{membershipNote(membership.coupleLabel)}</SideNote>
      )}

      <div className={styles.mailbox}>
        <div className={styles.email}>
          <span className={styles.emailLabel}>{WAITING.emailLabel}</span>
          <b className={styles.emailValue}>{email}</b>
        </div>
        <CopyEmailButton
          email={email}
          onToast={onToast}
          className={styles.copy}
        />
      </div>

      <ol className={styles.steps}>
        {WAITING.steps.map((step, index) => (
          <li key={step.before} className={styles.step}>
            <span className={styles.number}>{index + 1}</span>
            <span>
              {step.before}
              {step.bold && <b>{step.bold}</b>}
              {step.after}
            </span>
          </li>
        ))}
      </ol>

      <div aria-live="polite">
        {check === "checked" && (
          <p className={styles.checked}>
            <Clock className={styles.checkedIcon} aria-hidden="true" />
            {WAITING.checked}
          </p>
        )}
      </div>
      <FormAlert
        className={styles.alert}
        alert={
          check === "failed"
            ? { kind: "warning", ...WAITING.checkFailed }
            : null
        }
      />

      <div className={shared.actions}>
        <BusyButton
          pending={check === "checking"}
          pendingLabel={WAITING.checking}
          onClick={onCheck}
          className="flex-auto"
        >
          {WAITING.check}
        </BusyButton>
      </div>

      {canCreate && (
        <p className={shared.footNote}>
          {WAITING.createPrompt}{" "}
          <Link className={styles.create} href={ROUTES.onboarding}>
            {WAITING.create}
          </Link>
        </p>
      )}
    </>
  );
}
