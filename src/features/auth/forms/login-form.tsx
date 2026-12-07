"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ROUTES } from "@/lib/routes";
import shared from "../auth.module.css";
import { login, resendVerification } from "../client/auth-client";
import { AlertActions } from "../components/alert-actions";
import { EmailField } from "../components/email-field";
import { FormAlert } from "../components/form-alert";
import { FormHeading } from "../components/form-heading";
import { GoogleButton } from "../components/google-button";
import { GuestNote } from "../components/guest-note";
import { OrDivider } from "../components/or-divider";
import { PasswordField } from "../components/password-field";
import { RedirectProgress } from "../components/redirect-progress";
import { StatusPanel } from "../components/status-panel";
import { SubmitButton } from "../components/submit-button";
import { SwitchPrompt } from "../components/switch-prompt";
import { FIELD_IDS, PREFILL_EMAIL_KEY, type LoginNotice } from "../constants";
import {
  GUEST_NOTE,
  LOGIN_NOTICE_ALERTS,
  loginAlert,
  verificationResendAlert,
  verificationResentAlert,
  type AlertContent,
  type GoogleResult,
} from "../copy";
import { formatCountdown } from "../format";
import { useCooldown } from "../hooks/use-cooldown";
import { useDelayedRedirect } from "../hooks/use-delayed-redirect";
import { useFormFields } from "../hooks/use-form-fields";
import { loginSchema, validateForm } from "../validation";

const FIELDS = { email: FIELD_IDS.email, password: FIELD_IDS.password };

type LoginFormProps = {
  googleResult?: GoogleResult;
  /** Why the page opened, such as right after sign-up or sign-out. */
  notice?: LoginNotice;
  /** Same-site page to open after login instead of the default. */
  returnPath?: string | null;
};

export function LoginForm({
  googleResult,
  notice,
  returnPath,
}: LoginFormProps) {
  const { values, setValue, errors, reportErrors, reportServerErrors } =
    useFormFields({ email: "", password: "" }, FIELDS);
  const [pending, setPending] = useState(false);
  const [alert, setAlert] = useState<AlertContent | null>(
    notice ? LOGIN_NOTICE_ALERTS[notice] : null,
  );
  const lockout = useCooldown(0);
  const [resending, setResending] = useState(false);
  const [nextPath, setNextPath] = useState<string | null>(null);
  useDelayedRedirect(nextPath);

  // Sign-up leaves the new email in this tab's storage; use it once.
  useEffect(() => {
    if (notice !== "account-created") return;
    const email = window.sessionStorage.getItem(PREFILL_EMAIL_KEY);
    window.sessionStorage.removeItem(PREFILL_EMAIL_KEY);
    if (!email) return;
    setValue("email", email);
    document.getElementById(FIELDS.password)?.focus();
  }, [notice, setValue]);

  async function submit() {
    if (pending || lockout.remaining > 0) return;
    const parsed = validateForm(loginSchema, values);
    setAlert(null);
    if (!parsed.ok) {
      reportErrors(parsed.errors);
      return;
    }

    setPending(true);
    const result = await login(parsed.data);
    setPending(false);
    if (result.ok) {
      setNextPath(returnPath ?? result.data.nextPath);
      return;
    }
    const { error } = result;
    if (error.code === "VALIDATION_ERROR" && reportServerErrors(error.fields)) {
      return;
    }
    if (error.code === "INVALID_CREDENTIALS") setValue("password", "");
    if (error.code === "RATE_LIMITED" && error.retryAfterSeconds) {
      lockout.start(error.retryAfterSeconds);
    }
    setAlert(loginAlert(error, parsed.data.email));
  }

  async function resend() {
    const email = values.email.trim();
    setResending(true);
    const result = await resendVerification({ email });
    setResending(false);
    setAlert(
      result.ok
        ? verificationResentAlert(email)
        : verificationResendAlert(result),
    );
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  if (nextPath) {
    return (
      <StatusPanel tone="success" title="You're in.">
        <p className={shared.description}>Opening your wedding workspace…</p>
        <RedirectProgress href={nextPath} />
      </StatusPanel>
    );
  }

  return (
    <div className={shared.rise}>
      <FormHeading
        title={notice === "account-created" ? "Welcome." : "Welcome back."}
      >
        Log in to continue planning in your wedding workspace.
      </FormHeading>

      <FormAlert alert={alert} className="mt-7 empty:mt-0">
        <AlertActions
          action={alert?.action}
          onRetry={() => void submit()}
          onResend={() => void resend()}
          resending={resending}
        />
      </FormAlert>

      <form
        noValidate
        className={shared.form}
        aria-label="Log in"
        aria-busy={pending}
        onSubmit={onSubmit}
      >
        <EmailField
          id={FIELD_IDS.email}
          value={values.email}
          onChange={(event) => setValue("email", event.target.value)}
          readOnly={pending}
          error={errors.email}
        />
        <PasswordField
          id={FIELD_IDS.password}
          name="password"
          label="Password"
          autoComplete="current-password"
          value={values.password}
          onChange={(event) => setValue("password", event.target.value)}
          readOnly={pending}
          error={errors.password}
          labelAction={
            <Link className={shared.textLink} href={ROUTES.forgotPassword}>
              Forgot password?
            </Link>
          }
        />
        <SubmitButton
          pending={pending}
          pendingLabel="Logging in…"
          disabled={lockout.remaining > 0}
        >
          {lockout.remaining > 0
            ? `Try again in ${formatCountdown(lockout.remaining)}`
            : "Log in"}
        </SubmitButton>
      </form>

      <OrDivider />
      <GoogleButton intent="login" result={googleResult} disabled={pending} />
      <SwitchPrompt
        prompt="New to Make My Marriage?"
        linkLabel="Create an account"
        href={ROUTES.register}
      />
      <GuestNote>{GUEST_NOTE}</GuestNote>
    </div>
  );
}
