"use client";

import { useState, type FormEvent } from "react";
import { RotateCw } from "lucide-react";
import { ROUTES } from "@/lib/routes";
import shared from "../auth.module.css";
import { requestPasswordReset } from "../client/auth-client";
import { AlertAction } from "@/components/forms/alert-action";
import { EmailField } from "../components/email-field";
import { FormAlert } from "@/components/forms/form-alert";
import { FormHeading } from "../components/form-heading";
import { GuestNote } from "../components/guest-note";
import { SubmitButton } from "@/components/forms/submit-button";
import { SwitchPrompt } from "../components/switch-prompt";
import { FIELD_IDS } from "../constants";
import { forgotPasswordAlert, GUEST_NOTE, type AlertContent } from "../copy";
import { useFormFields } from "../hooks/use-form-fields";
import { forgotPasswordSchema, validateForm } from "../validation";
import { ResetLinkSent } from "./reset-link-sent";

const FIELDS = { email: FIELD_IDS.email };

export function ForgotPasswordForm() {
  const { values, setValue, errors, reportErrors, reportServerErrors } =
    useFormFields({ email: "" }, FIELDS);
  const [pending, setPending] = useState(false);
  const [alert, setAlert] = useState<AlertContent | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function submit() {
    if (pending) return;
    const parsed = validateForm(forgotPasswordSchema, values);
    setAlert(null);
    if (!parsed.ok) {
      reportErrors(parsed.errors);
      return;
    }

    setPending(true);
    const result = await requestPasswordReset(parsed.data);
    setPending(false);
    if (result.ok) {
      setSentTo(parsed.data.email);
      return;
    }
    const { error } = result;
    if (error.code === "VALIDATION_ERROR" && reportServerErrors(error.fields)) {
      return;
    }
    setAlert(forgotPasswordAlert(error));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  function useDifferentEmail() {
    setValue("email", "");
    setSentTo(null);
    requestAnimationFrame(() => document.getElementById(FIELDS.email)?.focus());
  }

  if (sentTo) {
    return (
      <ResetLinkSent email={sentTo} onUseDifferentEmail={useDifferentEmail} />
    );
  }

  return (
    <div className={shared.rise}>
      <FormHeading title="Forgot your password?">
        Enter the email you use for Make My Marriage. We&apos;ll send you a link
        to choose a new one.
      </FormHeading>

      <FormAlert alert={alert} className="mt-7 empty:mt-0">
        {alert?.action === "retry" && (
          <AlertAction icon={RotateCw} onClick={() => void submit()}>
            Try again
          </AlertAction>
        )}
      </FormAlert>

      <form
        noValidate
        className={shared.form}
        aria-label="Request a password reset link"
        aria-busy={pending}
        onSubmit={onSubmit}
      >
        <EmailField
          id={FIELDS.email}
          value={values.email}
          onChange={(event) => setValue("email", event.target.value)}
          readOnly={pending}
          error={errors.email}
        />
        <SubmitButton pending={pending} pendingLabel="Sending link…">
          Send reset link
        </SubmitButton>
      </form>

      <SwitchPrompt
        prompt="Remembered it?"
        linkLabel="Log in"
        href={ROUTES.login}
      />
      <GuestNote>{GUEST_NOTE}</GuestNote>
    </div>
  );
}
