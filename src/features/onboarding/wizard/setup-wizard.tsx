"use client";

import { useState } from "react";
import { localToday } from "@/lib/dates";
import { DEFAULT_TIMEZONE } from "../constants";
import { SetupComplete } from "../done/setup-complete";
import { initialsFromName } from "@/lib/initials";
import { OnboardingHeader } from "../header/onboarding-header";
import { useCoverUpload } from "../hooks/use-cover-upload";
import { useFamilyInvites } from "../hooks/use-family-invites";
import { useLocalToday } from "../hooks/use-local-today";
import { usePartnerInvite } from "../hooks/use-partner-invite";
import { usePendingInvitation } from "../hooks/use-pending-invitation";
import { useSetupWizard } from "../hooks/use-setup-wizard";
import shared from "../onboarding.module.css";
import { WorkspacePreview } from "../preview/workspace-preview";
import { CoverStep } from "../steps/cover-step";
import { DetailsStep } from "../steps/details-step";
import { FamilyStep } from "../steps/family-step";
import { PartnerStep } from "../steps/partner-step";
import type { OnboardingResume, WeddingDetails } from "../types";
import { SetupStepper } from "./setup-stepper";
import styles from "./setup-wizard.module.css";

const EMPTY_DETAILS: WeddingDetails = {
  partnerOne: "",
  partnerTwo: "",
  title: "",
  titleEdited: false,
  weddingDate: "",
  timezone: DEFAULT_TIMEZONE,
  location: "",
  description: "",
};

type SetupWizardProps = {
  fullName: string;
  email: string;
  /** Resumes an existing wedding at a later step, with its details filled in. */
  resume?: OnboardingResume;
};

/** The four-step wedding setup and its completion card. */
export function SetupWizard({ fullName, email, resume }: SetupWizardProps) {
  const wizard = useSetupWizard(resume?.step);
  const [details, setDetails] = useState(resume?.details ?? EMPTY_DETAILS);
  const [busy, setBusy] = useState(false);
  const today = useLocalToday() ?? localToday();
  const invitation = usePendingInvitation();
  const cover = useCoverUpload();
  const partner = usePartnerInvite(email);
  const family = useFamilyInvites(email, partner.invitedEmail);
  const coverUrl = cover.savedUrl;
  const { step } = wizard;

  return (
    <div className={shared.onboarding}>
      <OnboardingHeader
        email={email}
        action={wizard.created && step !== "done" ? "finishLater" : "signOut"}
      />
      {step === "done" ? (
        <SetupComplete
          details={details}
          today={today}
          coverUrl={coverUrl}
          partnerInvited={partner.status === "sent"}
          familyInvited={family.sentEmails.length}
        />
      ) : (
        <div className={styles.body}>
          <main className={styles.main}>
            <div className={styles.column}>
              <SetupStepper
                step={step}
                maxStep={wizard.maxStep}
                created={wizard.created}
                skipped={wizard.skipped}
                busy={busy}
                onGo={wizard.goTo}
              />
              {step === 1 && (
                <DetailsStep
                  details={details}
                  onChange={(patch) =>
                    setDetails((prev) => ({ ...prev, ...patch }))
                  }
                  created={wizard.created}
                  invitation={invitation}
                  today={today}
                  busy={busy}
                  onBusyChange={setBusy}
                  onSaved={wizard.created ? wizard.next : wizard.markCreated}
                />
              )}
              {step === 2 && (
                <CoverStep
                  cover={cover}
                  onBack={wizard.back}
                  onSkip={wizard.skip}
                  onNext={wizard.next}
                />
              )}
              {step === 3 && (
                <PartnerStep
                  partner={partner}
                  onBack={wizard.back}
                  onSkip={wizard.skip}
                  onNext={wizard.next}
                />
              )}
              {step === 4 && (
                <FamilyStep
                  family={family}
                  onBack={wizard.back}
                  onSkip={wizard.skip}
                  onFinish={wizard.finish}
                />
              )}
            </div>
          </main>
          <WorkspacePreview
            step={step}
            details={details}
            coverUrl={coverUrl}
            today={today}
            selfInitials={initialsFromName(fullName)}
            partnerEmail={partner.invitedEmail}
            familyEmails={family.sentEmails}
          />
        </div>
      )}
    </div>
  );
}
