import type * as React from "react";
import { CircleAlert, type LucideIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { errorIdFor } from "./field-ids";
import styles from "./text-field.module.css";

export type TextFieldProps = Omit<
  React.ComponentProps<typeof Input>,
  "id" | "size" | "className" | "aria-invalid" | "aria-describedby"
> & {
  id: string;
  label: string;
  /** Leading icon inside the field; omit for a plain input. */
  icon?: LucideIcon;
  error?: string;
  /** Content beside the label, such as a "Forgot password?" link. */
  labelAction?: React.ReactNode;
  /** Control inside the field's right edge, such as a show-password toggle. */
  trailing?: React.ReactNode;
  /** Id of help text below the field that describes the input. */
  hintId?: string;
  /** Help shown under the field, such as password requirements. */
  children?: React.ReactNode;
  /** `roomy` for the wedding setup wizard's taller fields. */
  size?: "md" | "roomy";
  className?: string;
};

/** Labelled input with an optional leading icon and an accessible inline error. */
export function TextField({
  id,
  label,
  icon: Icon,
  error,
  labelAction,
  trailing,
  hintId,
  children,
  size = "md",
  className,
  ...inputProps
}: TextFieldProps) {
  const errorId = errorIdFor(id);
  const describedBy =
    [error ? errorId : null, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={className}>
      <div className={styles.labelRow} data-size={size}>
        <Label htmlFor={id}>{label}</Label>
        {labelAction}
      </div>
      <div className={styles.control}>
        {Icon && (
          <Icon
            className={styles.icon}
            data-invalid={error ? "" : undefined}
            aria-hidden="true"
          />
        )}
        <Input
          id={id}
          size={size}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(Icon && "pl-11.5", trailing && "pr-14")}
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
