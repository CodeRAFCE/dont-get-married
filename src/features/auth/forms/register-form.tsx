"use client";

import { useState, type FormEvent } from "react";
import { User } from "lucide-react";
import { ROUTES } from "@/lib/routes";
import shared from "../auth.module.css";
import { register } from "../client/auth-client";
import { AlertActions } from "../components/alert-actions";
import { EmailField } from "../components/email-field";
import { FormAlert } from "../components/form-alert";
import { FormHeading } from "../components/form-heading";
import { GoogleButton } from "../components/google-button";
import { GuestNote } from "../components/guest-note";
import { OrDivider } from "../components/or-divider";
import { PasswordField } from "../components/password-field";
import { PasswordRequirements } from "../components/password-requirements";
import { SubmitButton } from "../components/submit-button";
import { SwitchPrompt } from "../components/switch-prompt";
import { TermsNote } from "../components/terms-note";
import { TextField } from "../components/text-field";
import { FIELD_IDS } from "../constants";
import {
  GUEST_NOTE,
  registerAlert,
  type AlertContent,
  type GoogleResult,
} from "../copy";
import { useFormFields } from "../hooks/use-form-fields";
import { registerSchema, validateForm } from "../validation";
import { AccountCreated } from "./account-created";
import { VerifyEmailSent } from "./verify-email-sent";

const FIELDS = {
  fullName: FIELD_IDS.fullName,
  email: FIELD_IDS.email,
  password: FIELD_IDS.newPassword,
};
const REQUIREMENTS_ID = `${FIELD_IDS.newPassword}-requirements`;

export function RegisterForm({
  googleResult,
}: {
  googleResult?: GoogleResult;
}) {
  const {
    values,
    setValues,
    setValue,
    errors,
    reportErrors,
    reportServerErrors,
  } = useFormFields({ fullName: "", email: "", password: "" }, FIELDS);
  const [pending, setPending] = useState(false);
  const [showUnmet, setShowUnmet] = useState(false);
  const [alert, setAlert] = useState<AlertContent | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [createdEmail, setCreatedEmail] = useState<string | null>(null);

  async function submit() {
    if (pending) return;
    const parsed = validateForm(registerSchema, values);
    setAlert(null);
    if (!parsed.ok) {
      setShowUnmet(true);
      reportErrors(parsed.errors);
      return;
    }

    setPending(true);
    const result = await register(parsed.data);
    setPending(false);
    if (result.ok) {
      if (result.data.verificationEmail === "skipped") {
        setCreatedEmail(parsed.data.email);
      } else setSentTo(parsed.data.email);
      return;
    }
    const { error } = result;
    if (error.code === "VALIDATION_ERROR" && reportServerErrors(error.fields)) {
      return;
    }
    setAlert(registerAlert(error));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  function useDifferentEmail() {
    setValues((current) => ({ ...current, email: "" }));
    setSentTo(null);
    requestAnimationFrame(() => document.getElementById(FIELDS.email)?.focus());
  }

  if (createdEmail) return <AccountCreated email={createdEmail} />;

  if (sentTo) {
    return (
      <VerifyEmailSent email={sentTo} onUseDifferentEmail={useDifferentEmail} />
    );
  }

  return (
    <div className={shared.rise}>
      <FormHeading title="Your beautiful beginning.">
        Create your account to plan your wedding, together.
      </FormHeading>

      <FormAlert alert={alert} className="mt-7 empty:mt-0">
        <AlertActions action={alert?.action} onRetry={() => void submit()} />
      </FormAlert>

      <form
        noValidate
        className={shared.form}
        aria-label="Create your account"
        aria-busy={pending}
        onSubmit={onSubmit}
      >
        <TextField
          id={FIELDS.fullName}
          name="name"
          label="Full name"
          icon={User}
          autoComplete="name"
          autoCapitalize="words"
          placeholder="Priya Sharma"
          value={values.fullName}
          onChange={(event) => setValue("fullName", event.target.value)}
          readOnly={pending}
          error={errors.fullName}
        />
        <EmailField
          id={FIELDS.email}
          autoComplete="email"
          value={values.email}
          onChange={(event) => setValue("email", event.target.value)}
          readOnly={pending}
          error={errors.email}
        />
        <PasswordField
          id={FIELDS.password}
          name="new-password"
          label="Password"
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
        <SubmitButton pending={pending} pendingLabel="Creating your account…">
          Create account
        </SubmitButton>
        <TermsNote />
      </form>

      <OrDivider />
      <GoogleButton
        intent="register"
        result={googleResult}
        disabled={pending}
      />
      <SwitchPrompt
        prompt="Already have an account?"
        linkLabel="Log in"
        href={ROUTES.login}
      />
      <GuestNote>{GUEST_NOTE}</GuestNote>
    </div>
  );
}
