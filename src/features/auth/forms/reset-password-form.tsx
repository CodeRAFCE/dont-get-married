"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/routes";
import shared from "../auth.module.css";
import { checkResetToken, type AuthError } from "../client/auth-client";
import { StatusPanel } from "../components/status-panel";
import { RESET_TOKEN_PARAM } from "../constants";
import {
  RESET_LINK_EXPIRED_BODY,
  resetLinkCheckAlert,
  type AlertContent,
} from "../copy";
import { NewPasswordForm } from "./new-password-form";

type View =
  | { name: "checking" }
  | { name: "form"; email: string }
  | { name: "done" }
  | { name: "expired" }
  | { name: "invalid" }
  | { name: "checkFailed"; alert: AlertContent };

/** Where a token error leaves the flow; other errors stay on the current view. */
function viewForTokenError(error: AuthError): View | null {
  if (error.code === "TOKEN_EXPIRED") return { name: "expired" };
  if (error.code === "TOKEN_INVALID") return { name: "invalid" };
  // A truncated or malformed link fails request validation on its token.
  if (error.code === "VALIDATION_ERROR" && error.fields?.token) {
    return { name: "invalid" };
  }
  return null;
}

/**
 * Checks the emailed link without using it up, then lets the user choose a
 * new password. The token leaves the address bar as soon as it is read.
 */
export function ResetPasswordForm({ token }: { token: string | null }) {
  const [view, setView] = useState<View>(() =>
    token ? { name: "checking" } : { name: "invalid" },
  );

  /** Resolves the view for a token; callers show "checking" first. */
  const check = useCallback(async (value: string) => {
    const result = await checkResetToken({ token: value });
    if (result.ok) return { name: "form", email: result.data.email } as const;
    return (
      viewForTokenError(result.error) ?? {
        name: "checkFailed" as const,
        alert: resetLinkCheckAlert(result.error),
      }
    );
  }, []);

  function retry() {
    if (!token) return;
    setView({ name: "checking" });
    void check(token).then(setView);
  }

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has(RESET_TOKEN_PARAM)) {
      url.searchParams.delete(RESET_TOKEN_PARAM);
      window.history.replaceState(window.history.state, "", url);
    }
    if (!token) return;
    let current = true;
    void check(token).then((next) => {
      if (current) setView(next);
    });
    return () => {
      current = false;
    };
  }, [token, check]);

  switch (view.name) {
    case "checking":
      return (
        <StatusPanel tone="busy" title="One moment.">
          <p className={shared.description}>Checking your reset link…</p>
        </StatusPanel>
      );
    case "form":
      return (
        <NewPasswordForm
          token={token ?? ""}
          email={view.email}
          onDone={() => setView({ name: "done" })}
          onTokenError={(error) => {
            const next = viewForTokenError(error);
            if (next) setView(next);
          }}
        />
      );
    case "done":
      return (
        <StatusPanel tone="success" title="Password updated.">
          <p className={shared.description}>
            You can now log in to your wedding workspace with your new password.
          </p>
          <div className={shared.actions}>
            <Button asChild size="lg" className="w-full">
              <Link href={ROUTES.login}>Log in</Link>
            </Button>
          </div>
        </StatusPanel>
      );
    case "checkFailed":
      return (
        <StatusPanel tone="warning" title="We couldn't check your link.">
          <p className={shared.description}>{view.alert.body}</p>
          <div className={shared.actions}>
            <Button size="lg" className="w-full" onClick={retry}>
              Try again
            </Button>
          </div>
        </StatusPanel>
      );
    default:
      return (
        <StatusPanel
          tone="warning"
          title={
            view.name === "expired"
              ? "This link has expired."
              : "This link can't be used."
          }
        >
          <p className={shared.description}>
            {view.name === "expired"
              ? RESET_LINK_EXPIRED_BODY
              : "It may have been used already, replaced by a newer link, or not copied in full. Ask for a new link to reset your password."}
          </p>
          <div className={shared.actions}>
            <Button asChild size="lg" className="w-full">
              <Link href={ROUTES.forgotPassword}>Send a new link</Link>
            </Button>
          </div>
        </StatusPanel>
      );
  }
}
