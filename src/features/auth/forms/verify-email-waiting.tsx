"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/routes";
import shared from "../auth.module.css";
import {
  resendPendingVerification,
  verificationStatus,
  type AuthError,
} from "../client/auth-client";
import { StatusPanel } from "../components/status-panel";
import { verificationStatusAlert } from "../copy";
import { EmailVerified } from "./email-verified";
import { VerifyEmailPending } from "./verify-email-pending";

type View =
  | { name: "loading" }
  | { name: "pending"; maskedEmail: string }
  | { name: "verified"; maskedEmail: string }
  | { name: "loadFailed"; error: AuthError };

/**
 * `/verify-email` without a link: the account this browser just signed up
 * with, or was refused login with, waiting for its email to be confirmed.
 * With no account waiting, the visitor is sent to log in.
 */
export function VerifyEmailWaiting() {
  const router = useRouter();
  const [view, setView] = useState<View>({ name: "loading" });

  async function load(): Promise<View | null> {
    const result = await verificationStatus();
    if (result.ok) {
      const { verified, maskedEmail } = result.data;
      return { name: verified ? "verified" : "pending", maskedEmail };
    }
    if (result.error.code === "UNAUTHENTICATED") {
      router.replace(ROUTES.login);
      return null;
    }
    return { name: "loadFailed", error: result.error };
  }

  function retry() {
    setView({ name: "loading" });
    void load().then((next) => next && setView(next));
  }

  useEffect(() => {
    let current = true;
    void load().then((next) => {
      if (current && next) setView(next);
    });
    return () => {
      current = false;
    };
    // Runs once on arrival; `load` only reads stable values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  switch (view.name) {
    case "loading":
      return (
        <StatusPanel tone="busy" title="One moment.">
          <p className={shared.description}>Checking your account…</p>
        </StatusPanel>
      );
    case "pending":
      return (
        <VerifyEmailPending
          maskedEmail={view.maskedEmail}
          resend={resendPendingVerification}
          onVerified={() =>
            setView({ name: "verified", maskedEmail: view.maskedEmail })
          }
        />
      );
    case "verified":
      return <EmailVerified maskedEmail={view.maskedEmail} />;
    case "loadFailed":
      return (
        <StatusPanel tone="warning" title="We couldn't check your account.">
          <p className={shared.description}>
            {verificationStatusAlert(view.error).body}
          </p>
          <div className={shared.actions}>
            <Button size="lg" className="w-full" onClick={retry}>
              <RotateCw aria-hidden="true" />
              Try again
            </Button>
          </div>
        </StatusPanel>
      );
  }
}
