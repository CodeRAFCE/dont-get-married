"use client";

import { useState, type FormEvent } from "react";
import { RotateCw } from "lucide-react";
import type { AlertMessage } from "@/components/forms/alert";
import { AlertAction } from "@/components/forms/alert-action";
import { FormAlert } from "@/components/forms/form-alert";
import { Spinner } from "@/components/forms/spinner";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/routes";
import {
  createWedding,
  updateWedding,
  type WeddingInput,
} from "../client/onboarding-client";
import { StepFooter } from "../components/step-footer";
import { StepHeading } from "../components/step-heading";
import { DETAILS, DETAILS_ALERTS } from "../copy";
import { FIELD_IDS } from "../constants";
import {
  DETAILS_API_FIELDS,
  validateDetails,
  type DetailsErrors,
  type DetailsField,
} from "../format";
import shared from "../onboarding.module.css";
import type { PendingInvitation, WeddingDetails } from "../types";
import { DetailsFields } from "./details-fields";
import { JoinHint } from "./join-hint";

type DetailsStepProps = {
  details: WeddingDetails;
  onChange: (patch: Partial<WeddingDetails>) => void;
  /** After creation, saving updates the same wedding. */
  created: boolean;
  invitation: PendingInvitation | null;
  today: string;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onSaved: () => void;
};

type DetailsAlert = { message: AlertMessage; action: "retry" | "dashboard" };

function toInput(details: WeddingDetails, created: boolean): WeddingInput {
  return {
    partnerOneName: details.partnerOne.trim(),
    partnerTwoName: details.partnerTwo.trim(),
    // Untouched, the API derives the title from the names; sending the
    // suggestion could exceed the title limit for long names.
    title: details.titleEdited ? details.title.trim() : "",
    weddingDate: details.weddingDate,
    timezone: details.timezone,
    location: details.location.trim() || (created ? "" : undefined),
    description: details.description.trim() || (created ? "" : undefined),
  };
}

/** The API's field messages in the form's terms, or `null` if none map. */
function detailsErrorsFrom(fields?: Record<string, string>) {
  const errors: DetailsErrors = {};
  for (const [name, message] of Object.entries(fields ?? {})) {
    const field = DETAILS_API_FIELDS[name];
    if (field && typeof message === "string") errors[field] = message;
  }
  return Object.keys(errors).length > 0 ? errors : null;
}

/** Field order on screen, so focus lands on the topmost problem. */
const FIELD_ORDER: readonly DetailsField[] = [
  "partnerOne",
  "partnerTwo",
  "title",
  "weddingDate",
  "location",
  "description",
];

function focusFirstError(errors: DetailsErrors) {
  const first = FIELD_ORDER.find((field) => errors[field]);
  if (first) document.getElementById(FIELD_IDS[first])?.focus();
}

/** Step 1, the only required step: creates the wedding, or saves changes. */
export function DetailsStep(props: DetailsStepProps) {
  const { details, created, busy } = props;
  const [errors, setErrors] = useState<DetailsErrors>({});
  const [alert, setAlert] = useState<DetailsAlert | null>(null);

  function change(patch: Partial<WeddingDetails>) {
    const cleared = { ...errors };
    for (const key of Object.keys(patch))
      delete cleared[key as keyof DetailsErrors];
    setErrors(cleared);
    props.onChange(patch);
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (busy) return;
    const found = validateDetails(details, props.today);
    setErrors(found);
    setAlert(null);
    if (Object.keys(found).length > 0) {
      focusFirstError(found);
      return;
    }
    props.onBusyChange(true);
    const input = toInput(details, created);
    const result = created
      ? await updateWedding(input)
      : await createWedding(input);
    props.onBusyChange(false);
    if (result.ok) {
      props.onSaved();
      return;
    }
    const { code } = result.error;
    const fieldErrors = detailsErrorsFrom(result.error.fields);
    if (code === "VALIDATION_ERROR" && fieldErrors) {
      setErrors(fieldErrors);
      focusFirstError(fieldErrors);
    } else if (code === "ALREADY_WEDDING_MEMBER") {
      setAlert({ message: DETAILS_ALERTS.conflict, action: "dashboard" });
    } else if (code === "NETWORK_ERROR") {
      setAlert({ message: DETAILS_ALERTS.network, action: "retry" });
    } else {
      const message = created
        ? DETAILS_ALERTS.saveFailed
        : DETAILS_ALERTS.server;
      setAlert({ message, action: "retry" });
    }
  }

  const label = busy
    ? created
      ? DETAILS.saving
      : DETAILS.creating
    : created
      ? DETAILS.save
      : DETAILS.create;

  return (
    <section className={shared.pane} aria-labelledby="step-1-heading">
      <StepHeading step={1} id="step-1-heading" />
      {!created &&
        (props.invitation ? (
          <JoinHint variant="invite" invitation={props.invitation} />
        ) : (
          <JoinHint variant="generic" />
        ))}
      <FormAlert
        alert={alert?.message ?? null}
        iconStyle="circle"
        className={alert ? "mt-6" : undefined}
      >
        {alert?.action === "retry" && (
          <AlertAction icon={RotateCw} onClick={() => void submit()}>
            {DETAILS.retry}
          </AlertAction>
        )}
        {alert?.action === "dashboard" && (
          <AlertAction href={ROUTES.dashboard}>
            {DETAILS.goToDashboard}
          </AlertAction>
        )}
      </FormAlert>
      <form
        className={shared.form}
        noValidate
        onSubmit={submit}
        aria-busy={busy}
      >
        <DetailsFields
          details={details}
          errors={errors}
          today={props.today}
          busy={busy}
          onChange={change}
        />
        <StepFooter>
          <Button
            type="submit"
            size="cta"
            disabled={busy}
            className={
              busy
                ? "disabled:bg-primary disabled:text-primary-foreground"
                : undefined
            }
          >
            {busy && <Spinner className="size-4.5" />}
            {label}
          </Button>
        </StepFooter>
      </form>
    </section>
  );
}
