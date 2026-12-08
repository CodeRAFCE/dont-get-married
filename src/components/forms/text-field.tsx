import type * as React from "react";
import { CircleAlert, type LucideIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { errorIdFor } from "../constants";
import styles from "./text-field.module.css";

export type TextFieldProps = Omit<
  React.ComponentProps<typeof Input>,
  "id" | "size" | "className" | "aria-invalid" | "aria-describedby"
> & {
  id: string;
  label: string;
  icon: LucideIcon;
  error?: string;
  /** Content beside the label, such as a "Forgot password?" link. */
  labelAction?: React.ReactNode;
  /** Control inside the field's right edge, such as a show-password toggle. */
  trailing?: React.ReactNode;
  /** Id of help text below the field that describes the input. */
  hintId?: string;
  /** Help shown under the field, such as password requirements. */
  children?: React.ReactNode;
  className?: string;
};

/** Labelled input with a leading icon and an accessible inline error. */
export function TextField({
  id,
  label,
  icon: Icon,
  error,
  labelAction,
  trailing,
  hintId,
  children,
  className,
  ...inputProps
}: TextFieldProps) {
  const errorId = errorIdFor(id);
  const describedBy =
    [error ? errorId : null, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={className}>
      <div className={styles.labelRow}>
        <Label htmlFor={id}>{label}</Label>
        {labelAction}
      </div>
      <div className={styles.control}>
        <Icon
          className={styles.icon}
          data-invalid={error ? "" : undefined}
          aria-hidden="true"
        />
        <Input
          id={id}
          size="md"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn("pl-11.5", trailing && "pr-14")}
          {...inputProps}
        />
        {trailing}
      </div>
      {error && (
        <p id={errorId} className={styles.error}>
          <CircleAlert className={styles.errorIcon} aria-hidden="true" />
          <span>
            <span className="sr-only">Error: </span>
            {error}
          </span>
        </p>
      )}
      {children}
    </div>
  );
}
