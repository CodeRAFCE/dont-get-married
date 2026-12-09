"use client";

import { ShieldCheck } from "lucide-react";
import { AlertAction } from "@/components/forms/alert-action";
import { FormAlert } from "@/components/forms/form-alert";
import { Spinner } from "@/components/forms/spinner";
import { Button } from "@/components/ui/button";
import { FormNote } from "../components/form-note";
import { HelpText } from "../components/help-text";
import { InitialsAvatar } from "../components/initials-avatar";
import { InviteEmailForm } from "../components/invite-email-form";
import { StatusChip } from "../components/status-chip";
import { StepFooter } from "../components/step-footer";
import { StepHeading } from "../components/step-heading";
import { ORGANIZER_INVITATIONS_AVAILABLE } from "@/features/wedding/constants";
import { FIELD_IDS } from "../constants";
import { FOOTER, PARTNER } from "../copy";
import { initialsFromEmail } from "@/lib/initials";
import type { PartnerInvite } from "../hooks/use-partner-invite";
import shared from "../onboarding.module.css";
import styles from "./partner-step.module.css";

type PartnerStepProps = {
  partner: PartnerInvite;
  onBack: () => void;
  onSkip: () => void;
  onNext: () => void;
};

/** Step 3, optional: invite the partner as an equal admin. */
export function PartnerStep({
  partner,
  onBack,
  onSkip,
  onNext,
}: PartnerStepProps) {
  const sending = partner.status === "sending";
  const sent = partner.status === "sent";

  return (
    <section className={shared.pane} aria-labelledby="step-3-heading">
      <StepHeading step={3} id="step-3-heading" />
      {ORGANIZER_INVITATIONS_AVAILABLE ? (
        <div className={shared.form}>
          <FormNote icon={ShieldCheck}>
            {PARTNER.noteBefore}
            <b>{PARTNER.noteStrong}</b>
            {PARTNER.noteAfter}
          </FormNote>
          {!sent && (
            <InviteEmailForm
              id={FIELD_IDS.partnerEmail}
              label={PARTNER.label}
              placeholder={PARTNER.placeholder}
              value={partner.email}
              error={partner.fieldError}
              busy={sending}
              onChange={partner.setEmail}
              onSubmit={partner.send}
            >
              <Button type="submit" size="cta" disabled={sending}>
                {sending && <Spinner className="size-4.5" />}
                {sending ? PARTNER.sending : PARTNER.send}
              </Button>
            </InviteEmailForm>
          )}
          <div>
            <FormAlert alert={partner.alert} iconStyle="circle">
              {partner.status === "failed" && (
                <AlertAction onClick={partner.send}>
                  {PARTNER.retry}
                </AlertAction>
              )}
            </FormAlert>
            {sent && (
              <div className={styles.sent} role="status">
                <InitialsAvatar initials={initialsFromEmail(partner.email)} />
                <div className={styles.text}>
                  <b>{partner.email}</b>
                  <span>{PARTNER.sentLine}</span>
                </div>
                <StatusChip status="awaiting" />
              </div>
            )}
          </div>
          <HelpText tone="info">{PARTNER.help}</HelpText>
        </div>
      ) : (
        <p>
          Organizer invitations are temporarily unavailable. You can finish
          setting up your wedding.
        </p>
      )}
      <StepFooter onBack={onBack}>
        {sent ? (
          <Button size="cta" onClick={onNext}>
            {FOOTER.continue}
          </Button>
        ) : (
          <Button
            variant="outline"
            size="cta"
            onClick={onSkip}
            disabled={sending}
          >
            {FOOTER.skip}
          </Button>
        )}
      </StepFooter>
    </section>
  );
}
