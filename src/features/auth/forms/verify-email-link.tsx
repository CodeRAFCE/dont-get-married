"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/routes";
import shared from "../auth.module.css";
import {
  resendVerification,
  verifyEmail,
  type AuthError,
} from "../client/auth-client";
import { StatusPanel } from "../components/status-panel";
import { RESET_TOKEN_PARAM } from "../constants";
import { verifyLinkCheckBody, verifyLinkSendAlert } from "../copy";
import { EmailVerified } from "./email-verified";
import { VerifyEmailPending } from "./verify-email-pending";
import { VerifyLinkExpired } from "./verify-link-expired";

type View =
  | { name: "verifying" }
  | { name: "verified"; maskedEmail: string }
  | { name: "already" }
  | { name: "expired"; maskedEmail: string }
  | { name: "resent"; maskedEmail: string }
  | { name: "invalid" }
  | { name: "linkError"; error: AuthError };

async function openLink(token: string): Promise<View> {
  const result = await verifyEmail({ token });
  if (result.ok) {
    return result.data.status === "alreadyVerified"
      ? { name: "already" }
      : { name: "verified", maskedEmail: result.data.maskedEmail };
  }
  const { error } = result;
  if (error.code === "TOKEN_EXPIRED") {
    return { name: "expired", maskedEmail: error.maskedEmail ?? "" };
  }
  if (error.code === "TOKEN_INVALID") return { name: "invalid" };
  // A truncated or malformed link fails request validation on its token.
  if (error.code === "VALIDATION_ERROR" && error.fields?.token) {
    return { name: "invalid" };
  }
  return { name: "linkError", error };
}

/**
 * One request per token while it is in flight, so a remounted page (React
 * Strict Mode runs effects twice in development) reports the first answer
 * instead of "Already verified".
 */
const inFlight = new Map<string, Promise<View>>();

function openLinkOnce(token: string) {
  let request = inFlight.get(token);
  if (!request) {
    request = openLink(token).finally(() => inFlight.delete(token));
    inFlight.set(token, request);
  }
  return request;
}

/**
 * Opens an emailed verification link. The link is used from script after the
 * page loads, so a scanner fetching the URL cannot use it up. The token
 * leaves the address bar as soon as it is read.
 */
export function VerifyEmailLink({ token }: { token: string }) {
  const [view, setView] = useState<View>({ name: "verifying" });

  function retry() {
    setView({ name: "verifying" });
    void openLinkOnce(token).then(setView);
  }

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has(RESET_TOKEN_PARAM)) {
      url.searchParams.delete(RESET_TOKEN_PARAM);
      window.history.replaceState(window.history.state, "", url);
    }
    let current = true;
    void openLinkOnce(token).then((next) => {
      if (current) setView(next);
    });
    return () => {
      current = false;
    };
  }, [token]);

  switch (view.name) {
    case "verifying":
      return (
        <StatusPanel tone="busy" title="One moment.">
          <p className={shared.description}>Confirming your email…</p>
        </StatusPanel>
      );
    case "verified":
      return <EmailVerified maskedEmail={view.maskedEmail} />;
    case "already":
      return (
        <StatusPanel tone="success" title="Already verified.">
          <p className={shared.description}>
            This email is confirmed. Log in to carry on planning.
          </p>
          <LoginAction />
        </StatusPanel>
      );
    case "expired":
      return (
        <VerifyLinkExpired
          token={token}
          maskedEmail={view.maskedEmail}
          onSent={() =>
            setView({ name: "resent", maskedEmail: view.maskedEmail })
          }
        />
      );
    case "resent":
      return (
        <VerifyEmailPending
          maskedEmail={view.maskedEmail}
          resend={() => resendVerification({ token })}
          onVerified={() =>
            setView({ name: "verified", maskedEmail: view.maskedEmail })
          }
          initialAlert={verifyLinkSendAlert({ ok: true })}
        />
      );
    case "invalid":
      return (
        <StatusPanel tone="warning" title="This link can't be used.">
          <p className={shared.description}>
            It may have been replaced by a newer link, or not copied in full.
            Log in and we&apos;ll offer to send you a new one.
          </p>
          <LoginAction />
        </StatusPanel>
      );
    case "linkError":
      return (
        <StatusPanel tone="warning" title="We couldn't check your link.">
          <p className={shared.description}>
            {verifyLinkCheckBody(view.error)}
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

function LoginAction() {
  return (
    <div className={shared.actions}>
      <Button asChild size="lg" className="w-full">
        <Link href={ROUTES.login}>Log in</Link>
      </Button>
    </div>
  );
}
