"use client";

import { useCallback, useState } from "react";
import type { FieldErrors } from "../validation";

/**
 * Controlled values plus per-field errors. Editing a field clears its error,
 * and `focusFirstError` moves focus to the first invalid field in form order.
 */
export function useFormFields<Values extends Record<string, string>>(
  initial: Values,
  fieldIds: Record<keyof Values, string>,
) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<
    FieldErrors<Extract<keyof Values, string>>
  >({});

  const setValue = useCallback((field: keyof Values, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!(field in current)) return current;
      const next = { ...current };
      delete next[field as Extract<keyof Values, string>];
      return next;
    });
  }, []);

  const focusFirstError = useCallback(
    (nextErrors: FieldErrors<Extract<keyof Values, string>>) => {
      const first = (Object.keys(fieldIds) as (keyof Values)[]).find(
        (field) => nextErrors[field as Extract<keyof Values, string>],
      );
      if (first) document.getElementById(fieldIds[first])?.focus();
    },
    [fieldIds],
  );

  /** Shows errors and focuses the first one. */
  const reportErrors = useCallback(
    (nextErrors: FieldErrors<Extract<keyof Values, string>>) => {
      setErrors(nextErrors);
      focusFirstError(nextErrors);
    },
    [focusFirstError],
  );

  /**
   * Shows field messages from a 422 response, ignoring unknown fields.
   * Returns false when none applied, so the caller can show a form alert.
   */
  const reportServerErrors = useCallback(
    (fields: Record<string, string> | undefined) => {
      const known: FieldErrors<Extract<keyof Values, string>> = {};
      for (const field of Object.keys(fieldIds)) {
        const message = fields?.[field];
        if (typeof message === "string") {
          known[field as Extract<keyof Values, string>] = message;
        }
      }
      if (Object.keys(known).length === 0) return false;
      reportErrors(known);
      return true;
    },
    [fieldIds, reportErrors],
  );

  return {
    values,
    setValues,
    setValue,
    errors,
    reportErrors,
    reportServerErrors,
  };
}
