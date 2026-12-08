import { Mail } from "lucide-react";
import { TextField, type TextFieldProps } from "@/components/forms/text-field";

type EmailFieldProps = Omit<
  TextFieldProps,
  | "name"
  | "label"
  | "icon"
  | "type"
  | "inputMode"
  | "autoCapitalize"
  | "spellCheck"
  | "placeholder"
>;

/** The "Email address" field shared by every account form. */
export function EmailField({
  autoComplete = "username email",
  ...props
}: EmailFieldProps) {
  return (
    <TextField
      name="email"
      label="Email address"
      icon={Mail}
      type="email"
      inputMode="email"
      autoComplete={autoComplete}
      autoCapitalize="none"
      spellCheck={false}
      placeholder="name@example.com"
      {...props}
    />
  );
}
