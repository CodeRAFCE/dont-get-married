"use client";

import { useState } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/routes";
import shared from "../auth.module.css";
import { verificationStatus, type AuthError } from "../client/auth-client";
import { EmailSteps } from "../components/email-steps";
import { FormAlert } from "@/components/forms/form-alert";
import { GuestNote } from "../components/guest-note";
import { Spinner } from "@/components/forms/spinner";
import { StatusPanel } from "../components/status-panel";
import { SwitchPrompt } from "../components/switch-prompt";
import { RESEND_COOLDOWN_SECONDS } from "../constants";
import {
  VERIFY_PAGE_STEPS,
  verificationStatusAlert,
  verifyLinkSendAlert,
  type AlertContent,
} from "../copy";
import { resendLabel } from "../format";
import { useCooldown } from "../hooks/use-cooldown";

type VerifyEmailPendingProps = {
  maskedEmail: string;
  /** Sends another link; which account it goes to depends on the caller. */
  resend: () => Promise<{ ok: true } | { ok: false; error: AuthError }>;
  onVerified: () => void;
  /** Shown on arrival, such as "A new link is on its way". */
  initialAlert?: AlertContent | null;
};

/** "Verify your email." Waits for the emailed link to be opened. */
export function VerifyEmailPending({
  maskedEmail,
  resend,
  onVerified,
  initialAlert = null,
}: VerifyEmailPendingProps) {
  const [alert, setAlert] = useState(initialAlert);
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);
  const cooldown = useCooldown(RESEND_COOLDOWN_SECONDS, {
    startNow: initialAlert?.kind === "success",
  });

  async function check() {
    if (checking) return;
    setChecking(true);
    setAlert(null);
    const result = await verificationStatus();
    setChecking(false);
    if (result.ok && result.data.verified) return onVerified();
    // No account waiting in this browser reads the same as "not yet".
    const missing = !result.ok && result.error.code === "UNAUTHENTICATED";
    setAlert(
      verificationStatusAlert(result.ok || missing ? undefined : result.error),
    );
  }

  async function sendAgain() {
    if (sending || cooldown.remaining > 0) return;
    setSending(true);
    setAlert(null);
    const result = await resend();
    setSending(false);
    setAlert(verifyLinkSendAlert(result));
    if (result.ok) cooldown.start();
  }

  return (
    <StatusPanel tone="mail" title="Verify your email.">
      <p className={shared.description} role="status">
        We&apos;ve sent a verification link to <strong>{maskedEmail}</strong>.
        Open it to finish setting up your account.
      </p>
      <FormAlert alert={alert} className="mt-6 empty:mt-0" />
      <EmailSteps steps={VERIFY_PAGE_STEPS} />
      <div className={shared.actions}>
        <Button
          size="lg"
          className="w-full"
          disabled={checking}
          onClick={() => void check()}
        >
          {checking ? (
            <>
              <Spinner className="size-5" />
              <span>Checking…</span>
            </>
          ) : (
            "I've verified my email"
          )}
        </Button>
        <Button
          variant="outline"
          size="lg"
          className="w-full bg-surface"
          disabled={sending || cooldown.remaining > 0}
          onClick={() => void sendAgain()}
        >
          {sending ? (
            <>
              <Spinner className="size-5" />
              <span>Sending…</span>
            </>
          ) : (
            <>
              <RotateCw aria-hidden="true" />
              <span className="tabular-nums">
                {resendLabel(cooldown.remaining)}
              </span>
            </>
          )}
        </Button>
      </div>
      <SwitchPrompt
        prompt="Wrong email?"
        linkLabel="Sign up again"
        href={ROUTES.register}
      />
      <GuestNote>
        Can&apos;t find it? It can take a minute or two to arrive. Check your
        spam or promotions folder too.
      </GuestNote>
    </StatusPanel>
  );
}
