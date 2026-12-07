import { z } from "zod";
import {
  FIELD_MESSAGES,
  meetsPasswordRequirements,
  PASSWORD_MAX_LENGTH,
} from "./validation";

/**
 * Request bodies for the auth API. Form rules come from `validation.ts` so the
 * screens and the server accept the same input.
 */
export {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
} from "./validation";

/** Emailed tokens are 43 base64url characters; accept a little slack. */
const tokenField = z
  .string({ error: "The link is missing its token." })
  .trim()
  .regex(/^[A-Za-z0-9_-]{20,128}$/, { error: "The link is not valid." });

export const tokenSchema = z.object({ token: tokenField });

export const resetPasswordRequestSchema = z.object({
  token: tokenField,
  password: z
    .string({ error: FIELD_MESSAGES.resetPasswordEmpty })
    .min(1, { error: FIELD_MESSAGES.resetPasswordEmpty })
    // Cheap guard before hashing; the requirement check counts characters.
    .max(PASSWORD_MAX_LENGTH * 4, { error: FIELD_MESSAGES.passwordWeak })
    .refine(meetsPasswordRequirements, { error: FIELD_MESSAGES.passwordWeak }),
});
