"use client";

import { useState } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { TextField, type TextFieldProps } from "@/components/forms/text-field";
import styles from "./password-field.module.css";

type PasswordFieldProps = Omit<TextFieldProps, "icon" | "type" | "trailing">;

/** Password input with a show/hide toggle. */
export function PasswordField(props: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <TextField
      {...props}
      type={visible ? "text" : "password"}
      icon={LockKeyhole}
      autoCapitalize="none"
      spellCheck={false}
      trailing={
        <button
          type="button"
          className={styles.toggle}
          aria-controls={props.id}
          aria-label="Show password"
          aria-pressed={visible}
          onClick={() => setVisible((isVisible) => !isVisible)}
        >
          <Icon className={styles.toggleIcon} aria-hidden="true" />
        </button>
      }
    />
  );
}
