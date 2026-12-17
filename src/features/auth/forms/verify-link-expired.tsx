"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import shared from "../auth.module.css";
import { resendVerification } from "../client/auth-client";
import { FormAlert } from "@/components/forms/form-alert";
import { Spinner } from "@/components/forms/spinner";
import { StatusPanel } from "../components/status-panel";
import {
  VERIFY_LINK_LIFETIME_NOTE,
  verifyLinkSendAlert,
  type AlertContent,
} from "../copy";

type VerifyLinkExpiredProps = {
  token: string;
  maskedEmail: string;
  /** Called once a fresh link is on its way. */
  onSent: () => void;
};

/** Expired link: sends a fresh one to the same account without typing. */
export function VerifyLinkExpired({
  token,
  maskedEmail,
  onSent,
}: VerifyLinkExpiredProps) {
  const [sending, setSending] = useState(false);
  const [alert, setAlert] = useState<AlertContent | null>(null);

  async function send() {
    if (sending) return;
    setSending(true);
    setAlert(null);
    const result = await resendVerification({ token });
    setSending(false);
    if (result.ok) onSent();
    else setAlert(verifyLinkSendAlert(result));
  }

  return (
    <StatusPanel tone="warning" title="This link has expired.">
      <p className={shared.description}>
        {VERIFY_LINK_LIFETIME_NOTE} We&apos;ll send a fresh one to{" "}
        {maskedEmail ? <strong>{maskedEmail}</strong> : "your email"}.
      </p>
      <FormAlert alert={alert} className="mt-6 empty:mt-0" />
      <div className={shared.actions}>
        <Button
          size="lg"
          className="w-full"
          disabled={sending}
          onClick={() => void send()}
        >
          {sending ? (
            <>
              <Spinner className="size-5" />
              <span>Sending…</span>
            </>
          ) : (
            "Send a new link"
          )}
        </Button>
      </div>
    </StatusPanel>
  );
}
