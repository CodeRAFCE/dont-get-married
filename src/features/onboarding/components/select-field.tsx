import type * as React from "react";
import { ChevronDown } from "lucide-react";
import { Label } from "@/components/ui/label";
import { inputVariants } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import styles from "./select-field.module.css";

type SelectFieldProps = Omit<
  React.ComponentProps<"select">,
  "id" | "className"
> & {
  id: string;
  label: string;
  options: readonly { value: string; label: string }[];
};

/** Labelled native select styled like the text fields. */
export function SelectField({
  id,
  label,
  options,
  ...props
}: SelectFieldProps) {
  return (
    <div>
      <div className={styles.labelRow}>
        <Label htmlFor={id}>{label}</Label>
      </div>
      <div className={styles.control}>
        <select
          id={id}
          className={cn(inputVariants({ size: "roomy" }), styles.select)}
          {...props}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className={styles.chevron} aria-hidden="true" />
      </div>
    </div>
  );
}
