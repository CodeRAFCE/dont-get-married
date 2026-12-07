"use client";

import { useState } from "react";
import shared from "../auth.module.css";
import { requestPasswordReset } from "../client/auth-client";
import { EmailSteps } from "../components/email-steps";
import { FormAlert } from "../components/form-alert";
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
import { maskEmail } from "../format";
import { useCooldown } from "../hooks/use-cooldown";

type ResetLinkSentProps = {
  email: string;
  onUseDifferentEmail: () => void;
};

function resendLabel(remaining: number) {
  if (remaining === 0) return "Resend link";
  const minutes = Math.floor(remaining / 60);
  const seconds = String(remaining % 60).padStart(2, "0");
  return `Resend link in ${minutes}:${seconds}`;
}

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
        Can&apos;t find it? Check your spam or promotions folder. If you signed
        up with Google, there&apos;s no password to reset: use{" "}
        <b>Continue with Google</b> on the log-in page.
      </GuestNote>
    </StatusPanel>
  );
}
