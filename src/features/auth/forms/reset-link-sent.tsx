"use client";

import { useState } from "react";
import shared from "../auth.module.css";
import { requestPasswordReset } from "../client/auth-client";
import { EmailSteps } from "../components/email-steps";
import { FormAlert } from "@/components/forms/form-alert";
import { GuestNote } from "../components/guest-note";
import { ResendActions } from "../components/resend-actions";
import { StatusPanel } from "../components/status-panel";
import {
  RESEND_COOLDOWN_SECONDS,
  RESET_LINK_LIFETIME_MINUTES,
} from "../constants";
import {
  RESET_EMAIL_STEPS,
  resetLinkResendAlert,
  type AlertContent,
} from "../copy";
import { maskEmail, resendLabel } from "../format";
import { useCooldown } from "../hooks/use-cooldown";

type ResetLinkSentProps = {
  email: string;
  onUseDifferentEmail: () => void;
};

/** Neutral confirmation: it never says whether the account exists. */
export function ResetLinkSent({
  email,
  onUseDifferentEmail,
}: ResetLinkSentProps) {
  const [sending, setSending] = useState(false);
  const [alert, setAlert] = useState<AlertContent | null>(null);
  const { remaining, start } = useCooldown(RESEND_COOLDOWN_SECONDS, {
    startNow: true,
  });

  async function resend() {
    if (sending || remaining > 0) return;
    setSending(true);
    setAlert(null);
    const result = await requestPasswordReset({ email });
    setSending(false);
    setAlert(resetLinkResendAlert(result));
    if (result.ok) start();
  }

  return (
    <StatusPanel tone="mail" title="Check your inbox.">
      <p className={shared.description} role="status">
        If an account uses <strong>{maskEmail(email)}</strong>, we&apos;ve
        emailed it a link to reset your password. The link works for{" "}
        {RESET_LINK_LIFETIME_MINUTES} minutes.
      </p>
      <FormAlert alert={alert} className="mt-6 empty:mt-0" />
      <EmailSteps steps={RESET_EMAIL_STEPS} />
      <ResendActions
        label={resendLabel(remaining)}
        sending={sending}
        waiting={remaining > 0}
        onResend={() => void resend()}
        onUseDifferentEmail={onUseDifferentEmail}
      />
      <GuestNote>
        Can&apos;t find it? Check your spam or promotions folder. Signed up with
        Google? You can keep using <b>Continue with Google</b>, or use this link
        to add a password too.
      </GuestNote>
    </StatusPanel>
  );
}
