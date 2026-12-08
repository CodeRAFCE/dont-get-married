"use client";

import { useEffect } from "react";
import shared from "../auth.module.css";
import { RedirectProgress } from "../components/redirect-progress";
import { StatusPanel } from "../components/status-panel";
import { PREFILL_EMAIL_KEY } from "../constants";
import { loginUrl } from "../format";
import { useDelayedRedirect } from "../hooks/use-delayed-redirect";

const LOGIN_AFTER_SIGN_UP = loginUrl("account-created");

/**
 * Shown after sign-up while email verification is off. Leaves the email in
 * this tab's storage so the login form can fill it in, then moves on.
 */
export function AccountCreated({ email }: { email: string }) {
  useEffect(() => {
    window.sessionStorage.setItem(PREFILL_EMAIL_KEY, email);
  }, [email]);
  useDelayedRedirect(LOGIN_AFTER_SIGN_UP);

  return (
    <StatusPanel tone="success" title="Your account is ready.">
      <p className={shared.description}>
        Taking you to the login page so you can sign in…
      </p>
      <RedirectProgress href={LOGIN_AFTER_SIGN_UP} />
    </StatusPanel>
  );
}
