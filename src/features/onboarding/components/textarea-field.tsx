import type * as React from "react";
import { Label } from "@/components/ui/label";
import { inputVariants } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import styles from "./textarea-field.module.css";

type TextareaFieldProps = Omit<
  React.ComponentProps<"textarea">,
  "id" | "className" | "aria-describedby"
> & {
  id: string;
  countId: string;
  label: string;
  labelAction?: React.ReactNode;
  maxLength: number;
  value: string;
};

/** Labelled textarea with a live "n / max" character count. */
export function TextareaField({
  id,
  countId,
  label,
  labelAction,
  maxLength,
  value,
  ...props
}: TextareaFieldProps) {
  return (
    <div>
      <div className={styles.labelRow}>
        <Label htmlFor={id}>{label}</Label>
        {labelAction}
      </div>
      <textarea
        id={id}
        value={value}
        maxLength={maxLength}
        aria-describedby={countId}
        className={cn(inputVariants({ size: "roomy" }), styles.textarea)}
        {...props}
      />
      <div className={styles.count} id={countId}>
        {value.length} / {maxLength}
      </div>
    </div>
  );
}
