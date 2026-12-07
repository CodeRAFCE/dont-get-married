import "server-only";
import { getAuthConfig } from "@/lib/auth/config";
import { connectToDatabase } from "@/lib/database/connect";
import { sendEmail } from "@/lib/email/send-email";
import { RESET_LINK_LIFETIME_MINUTES } from "../constants";
import { resetPasswordMessage } from "../emails/reset-password-message";
import { normalizeEmail, User } from "../models/user";
import { issueEmailToken } from "./email-tokens";

/**
 * Emails a reset link when an active account exists (FR-AUTH-003). Returns
 * nothing either way so the route can answer with the same 202, and a failed
 * send is only logged, never revealed.
 */
export async function requestPasswordReset(email: string) {
  await connectToDatabase();
  const user = await User.findOne({
    emailNormalized: normalizeEmail(email),
    status: "active",
  });
  if (!user) return;

  const token = await issueEmailToken({
    userId: user._id,
    emailNormalized: user.emailNormalized,
    purpose: "resetPassword",
    lifetimeMs: RESET_LINK_LIFETIME_MINUTES * 60 * 1000,
  });
  const result = await sendEmail(
    resetPasswordMessage({
      to: user.email,
      fullName: user.fullName,
      appBaseUrl: getAuthConfig().appBaseUrl,
      token,
    }),
  );
  if (!result.ok) console.error("Password reset email was not delivered.");
}
