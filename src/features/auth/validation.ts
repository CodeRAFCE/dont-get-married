import { z } from "zod";

/**
 * Account form rules, shared by the screens and, later, the auth API so both
 * sides accept and reject the same input. Messages follow the design mockups.
 */

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 64;
export const FULL_NAME_MAX_LENGTH = 100;
export const EMAIL_MAX_LENGTH = 254;

/** Lenient shape check; the verification email proves the address works. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const FIELD_MESSAGES = {
  nameEmpty: "Enter your full name.",
  nameLong: `Use ${FULL_NAME_MAX_LENGTH} characters or fewer.`,
  emailEmpty: "Enter your email address.",
  emailInvalid: "Enter a valid email address, like name@example.com.",
  passwordEmpty: "Enter your password.",
  newPasswordEmpty: "Create a password.",
  resetPasswordEmpty: "Create a new password.",
  passwordWeak: `Use ${PASSWORD_MIN_LENGTH} to ${PASSWORD_MAX_LENGTH} characters, including a letter and a number.`,
  confirmEmpty: "Re-enter your new password.",
  confirmMismatch: "These passwords don't match.",
} as const;

/** Counts user-perceived code points, so an emoji is one character. */
function characterCount(value: string) {
  return [...value].length;
}

export type PasswordRequirement = {
  id: "length" | "letter" | "number";
  label: string;
  isMet: (password: string) => boolean;
};

/** Drives both the live checklist and the password schema. */
export const PASSWORD_REQUIREMENTS: readonly PasswordRequirement[] = [
  {
    id: "length",
    label: `${PASSWORD_MIN_LENGTH} to ${PASSWORD_MAX_LENGTH} characters`,
    isMet: (password) => {
      const length = characterCount(password);
      return length >= PASSWORD_MIN_LENGTH && length <= PASSWORD_MAX_LENGTH;
    },
  },
  {
    id: "letter",
    label: "A letter",
    isMet: (password) => /\p{L}/u.test(password),
  },
  {
    id: "number",
    label: "A number",
    isMet: (password) => /\p{Nd}/u.test(password),
  },
];

export function meetsPasswordRequirements(password: string) {
  return PASSWORD_REQUIREMENTS.every(({ isMet }) => isMet(password));
}

export const emailField = z
  .string()
  .trim()
  .min(1, { error: FIELD_MESSAGES.emailEmpty })
  .max(EMAIL_MAX_LENGTH, { error: FIELD_MESSAGES.emailInvalid })
  .regex(EMAIL_PATTERN, { error: FIELD_MESSAGES.emailInvalid });

function newPasswordField(emptyMessage: string) {
  return z
    .string()
    .min(1, { error: emptyMessage })
    .refine(meetsPasswordRequirements, { error: FIELD_MESSAGES.passwordWeak });
}

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, { error: FIELD_MESSAGES.passwordEmpty }),
});

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, { error: FIELD_MESSAGES.nameEmpty })
    .refine((name) => characterCount(name) <= FULL_NAME_MAX_LENGTH, {
      error: FIELD_MESSAGES.nameLong,
    }),
  email: emailField,
  password: newPasswordField(FIELD_MESSAGES.newPasswordEmpty),
});

export const forgotPasswordSchema = z.object({ email: emailField });

export const resetPasswordSchema = z
  .object({
    password: newPasswordField(FIELD_MESSAGES.resetPasswordEmpty),
    confirmPassword: z.string().min(1, { error: FIELD_MESSAGES.confirmEmpty }),
  })
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    error: FIELD_MESSAGES.confirmMismatch,
    path: ["confirmPassword"],
    // Report a mismatch even when the new password is still too weak.
    when: ({ value }) => {
      const { password, confirmPassword } = (value ?? {}) as Record<
        string,
        unknown
      >;
      return (
        typeof password === "string" &&
        password.length > 0 &&
        typeof confirmPassword === "string" &&
        confirmPassword.length > 0
      );
    },
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

export type ValidationResult<Data> =
  | { ok: true; data: Data }
  | { ok: false; errors: FieldErrors<Extract<keyof Data, string>> };

/** Parses form values and keeps the first message for each field. */
export function validateForm<Schema extends z.ZodType<Record<string, unknown>>>(
  schema: Schema,
  values: z.input<Schema>,
): ValidationResult<z.output<Schema>> {
  const result = schema.safeParse(values);
  if (result.success) return { ok: true, data: result.data };

  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !(field in errors)) {
      errors[field] = issue.message;
    }
  }
  return {
    ok: false,
    errors: errors as FieldErrors<Extract<keyof z.output<Schema>, string>>,
  };
}
