"use client";

import { useState, type FormEvent } from "react";
import shared from "../auth.module.css";
import { resetPassword, type AuthError } from "../client/auth-client";
import { AlertActions } from "../components/alert-actions";
import { FormAlert } from "@/components/forms/form-alert";
import { FormHeading } from "../components/form-heading";
import { MatchHint } from "../components/match-hint";
import { PasswordField } from "../components/password-field";
import { PasswordRequirements } from "../components/password-requirements";
import { SubmitButton } from "@/components/forms/submit-button";
import { FIELD_IDS } from "../constants";
import { resetPasswordAlert, type AlertContent } from "../copy";
import { maskEmail } from "../format";
import { useFormFields } from "../hooks/use-form-fields";
import { resetPasswordSchema, validateForm } from "../validation";

const FIELDS = {
  password: FIELD_IDS.newPassword,
  confirmPassword: FIELD_IDS.confirmPassword,
};
const REQUIREMENTS_ID = `${FIELD_IDS.newPassword}-requirements`;
const MATCH_ID = `${FIELD_IDS.confirmPassword}-match`;

type NewPasswordFormProps = {
  token: string;
  email: string;
  onDone: () => void;
  onTokenError: (error: AuthError) => void;
};

export function NewPasswordForm({
  token,
  email,
  onDone,
  onTokenError,
}: NewPasswordFormProps) {
  const {
    values,
    setValues,
    setValue,
    errors,
    reportErrors,
    reportServerErrors,
  } = useFormFields({ password: "", confirmPassword: "" }, FIELDS);
  const [pending, setPending] = useState(false);
  const [showUnmet, setShowUnmet] = useState(false);
  const [alert, setAlert] = useState<AlertContent | null>(null);
  const matches =
    values.confirmPassword.length > 0 &&
    values.confirmPassword === values.password &&
    !errors.confirmPassword;

  async function submit() {
    if (pending) return;
    const parsed = validateForm(resetPasswordSchema, values);
    setAlert(null);
    if (!parsed.ok) {
      setShowUnmet(true);
      reportErrors(parsed.errors);
      return;
    }

    setPending(true);
    const result = await resetPassword({
      token,
      password: parsed.data.password,
    });
    setPending(false);
    if (result.ok) {
      setValues({ password: "", confirmPassword: "" });
      onDone();
      return;
    }
    const { error } = result;
    if (error.code === "TOKEN_EXPIRED" || error.code === "TOKEN_INVALID") {
      onTokenError(error);
      return;
    }
    if (error.code === "VALIDATION_ERROR" && reportServerErrors(error.fields)) {
      return;
    }
    setAlert(resetPasswordAlert(error));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  return (
    <div className={shared.rise}>
      <FormHeading title="Choose a new password.">
        For <strong>{maskEmail(email)}</strong>. You&apos;ll use it to log in
        from now on.
      </FormHeading>

      <FormAlert alert={alert} className="mt-7 empty:mt-0">
        <AlertActions action={alert?.action} onRetry={() => void submit()} />
      </FormAlert>

      <form
        noValidate
        className={shared.form}
        aria-label="Choose a new password"
        aria-busy={pending}
        onSubmit={onSubmit}
      >
        {/* Lets password managers save the new password against the account. */}
        <input
          type="text"
          name="username"
          autoComplete="username"
          value={email}
          readOnly
          hidden
        />
        <PasswordField
          id={FIELDS.password}
          name="new-password"
          label="New password"
          autoComplete="new-password"
          value={values.password}
          onChange={(event) => setValue("password", event.target.value)}
          readOnly={pending}
          error={errors.password}
          hintId={REQUIREMENTS_ID}
        >
          <PasswordRequirements
            id={REQUIREMENTS_ID}
            password={values.password}
            showUnmet={showUnmet}
          />
        </PasswordField>
        <PasswordField
          id={FIELDS.confirmPassword}
          name="confirm-password"
          label="Confirm new password"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={(event) => setValue("confirmPassword", event.target.value)}
          readOnly={pending}
          error={errors.confirmPassword}
          hintId={matches ? MATCH_ID : undefined}
        >
          {matches && <MatchHint id={MATCH_ID} />}
        </PasswordField>
        <SubmitButton pending={pending} pendingLabel="Updating password…">
          Update password
        </SubmitButton>
      </form>
    </div>
  );
}
