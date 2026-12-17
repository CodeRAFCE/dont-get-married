import type { FormEvent, ReactNode } from "react";
import { TextField } from "@/components/forms/text-field";
import styles from "./invite-email-form.module.css";

type InviteEmailFormProps = {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  error: string | null;
  busy: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
  /** The submit button. */
  children: ReactNode;
};

/** One email field with its submit button beside it (stacked on phones). */
export function InviteEmailForm(props: InviteEmailFormProps) {
  function submit(event: FormEvent) {
    event.preventDefault();
    props.onSubmit();
  }

  return (
    <form className={styles.row} noValidate onSubmit={submit}>
      <TextField
        size="roomy"
        className={styles.field}
        id={props.id}
        label={props.label}
        type="email"
        inputMode="email"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder={props.placeholder}
        value={props.value}
        error={props.error ?? undefined}
        readOnly={props.busy}
        onChange={(event) => props.onChange(event.target.value)}
      />
      <div className={styles.action}>{props.children}</div>
    </form>
  );
}
