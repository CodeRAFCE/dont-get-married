"use client";

import { useState } from "react";
import shared from "../auth.module.css";
import { resendVerification } from "../client/auth-client";
import { EmailSteps } from "../components/email-steps";
import { FormAlert } from "../components/form-alert";
import { GuestNote } from "../components/guest-note";
import { ResendActions } from "../components/resend-actions";
import { StatusPanel } from "../components/status-panel";
import {
  VERIFY_EMAIL_STEPS,
  verificationResendAlert,
  type AlertContent,
} from "../copy";
import { maskEmail } from "../format";

type VerifyEmailSentProps = {
  email: string;
  onUseDifferentEmail: () => void;
};

/** Shown after sign-up while the account waits for email verification. */
export function VerifyEmailSent({
  email,
  onUseDifferentEmail,
}: VerifyEmailSentProps) {
  const [sending, setSending] = useState(false);
  const [alert, setAlert] = useState<AlertContent | null>(null);

  async function resend() {
    setSending(true);
    setAlert(null);
    const result = await resendVerification({ email });
    setSending(false);
    setAlert(verificationResendAlert(result));
  }

  return (
    <StatusPanel tone="mail" title="Check your inbox.">
      <p className={shared.description} role="status">
        Your account is created. We&apos;ve sent a verification link to{" "}
        <strong>{maskEmail(email)}</strong>.
      </p>
      <FormAlert alert={alert} className="mt-6 empty:mt-0" />
      <EmailSteps steps={VERIFY_EMAIL_STEPS} />
      <ResendActions
        label="Resend verification email"
        sending={sending}
        onResend={() => void resend()}
        onUseDifferentEmail={onUseDifferentEmail}
      />
      <GuestNote>
        Can&apos;t find it? Check your spam or promotions folder. It can take a
        couple of minutes to arrive.
      </GuestNote>
    </StatusPanel>
  );
}
