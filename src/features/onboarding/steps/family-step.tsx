"use client";

import { useState } from "react";
import { Plus, Users } from "lucide-react";
import { FormAlert } from "@/components/forms/form-alert";
import { Spinner } from "@/components/forms/spinner";
import { Button } from "@/components/ui/button";
import { FormNote } from "../components/form-note";
import { InviteEmailForm } from "../components/invite-email-form";
import { StepFooter } from "../components/step-footer";
import { StepHeading } from "../components/step-heading";
import { ORGANIZER_INVITATIONS_AVAILABLE } from "@/features/wedding/constants";
import { FIELD_IDS } from "../constants";
import { FAMILY, familySendLabel, FOOTER } from "../copy";
import type { FamilyInvites } from "../hooks/use-family-invites";
import shared from "../onboarding.module.css";
import { FamilyInviteList } from "./family-invite-list";
import styles from "./family-step.module.css";

type FamilyStepProps = {
  family: FamilyInvites;
  onBack: () => void;
  onSkip: () => void;
  /** `anySent`: whether at least one family invitation went out. */
  onFinish: (anySent: boolean) => void;
};

/**
 * Step 4, optional: queue family emails, then invite them as managers. While
 * emails are queued, finishing asks whether to send them first.
 */
export function FamilyStep({
  family,
  onBack,
  onSkip,
  onFinish,
}: FamilyStepProps) {
  const { busy } = family;
  const [finishing, setFinishing] = useState(false);
  const showSend = family.queued > 0 || busy;
  // Held while Send and finish runs, so the buttons don't swap mid-send.
  const askBeforeFinish = family.queued > 0 || finishing;

  async function sendAndFinish() {
    setFinishing(true);
    const outcome = await family.sendAll();
    setFinishing(false);
    if (outcome.failed === 0) onFinish(outcome.sent > 0);
  }

  return (
    <section className={shared.pane} aria-labelledby="step-4-heading">
      <StepHeading step={4} id="step-4-heading" />
      {ORGANIZER_INVITATIONS_AVAILABLE ? (
        <div className={shared.form}>
          <FormNote icon={Users}>
            <b>{FAMILY.noteStrong}</b>
            {FAMILY.noteAfter}
          </FormNote>
          <InviteEmailForm
            id={FIELD_IDS.familyEmail}
            label={FAMILY.label}
            placeholder={FAMILY.placeholder}
            value={family.input}
            error={family.inputError}
            busy={busy}
            onChange={family.setInput}
            onSubmit={family.add}
          >
            <Button type="submit" variant="outline" size="cta" disabled={busy}>
              <Plus aria-hidden="true" />
              {FAMILY.add}
            </Button>
          </InviteEmailForm>
          <div>
            <FamilyInviteList
              rows={family.rows}
              busy={busy}
              onRemove={family.remove}
            />
            <FormAlert
              alert={family.alert}
              iconStyle="circle"
              className={family.alert ? "mt-6" : undefined}
            />
            {showSend && (
              <div className={styles.sendRow}>
                <span>
                  {family.hasFailed ? FAMILY.hintRetry : FAMILY.hintMore}
                </span>
                <Button
                  size="md"
                  disabled={busy}
                  onClick={() => void family.sendAll()}
                >
                  {busy && <Spinner />}
                  {busy
                    ? FAMILY.sending
                    : familySendLabel(family.queued, family.hasFailed)}
                </Button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <p>
          Organizer invitations are temporarily unavailable. You can finish
          setting up your wedding.
        </p>
      )}
      <StepFooter onBack={onBack}>
        {askBeforeFinish ? (
          <>
            <Button
              variant="outline"
              size="cta"
              onClick={() => onFinish(family.sentEmails.length > 0)}
              disabled={busy}
            >
              {FAMILY.finishWithoutSending}
            </Button>
            <Button
              size="cta"
              onClick={() => void sendAndFinish()}
              disabled={busy}
            >
              {finishing && <Spinner />}
              {finishing ? FAMILY.sending : FAMILY.sendAndFinish}
            </Button>
          </>
        ) : (
          <>
            {family.sentEmails.length === 0 && (
              <Button
                variant="outline"
                size="cta"
                onClick={onSkip}
                disabled={busy}
              >
                {FOOTER.skip}
              </Button>
            )}
            <Button
              size="cta"
              onClick={() => onFinish(family.sentEmails.length > 0)}
              disabled={busy}
            >
              {FAMILY.finish}
            </Button>
          </>
        )}
      </StepFooter>
    </section>
  );
}
