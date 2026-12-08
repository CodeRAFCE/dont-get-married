import "server-only";
import type { Types } from "mongoose";
import { getAuthConfig } from "@/lib/auth/config";
import { sendEmail } from "@/lib/email/send-email";
import { VERIFY_LINK_LIFETIME_HOURS } from "../constants";
import { verifyEmailMessage } from "../emails/verify-email-message";
import { issueEmailToken } from "./email-tokens";

/** Issues a fresh verification link and emails it. Reports delivery truthfully. */
export async function sendVerificationEmail(user: {
  _id: Types.ObjectId;
  fullName: string;
  email: string;
  emailNormalized: string;
}) {
  const token = await issueEmailToken({
    userId: user._id,
    emailNormalized: user.emailNormalized,
    purpose: "verifyEmail",
    lifetimeMs: VERIFY_LINK_LIFETIME_HOURS * 60 * 60 * 1000,
  });
  const result = await sendEmail(
    verifyEmailMessage({
      to: user.email,
      fullName: user.fullName,
      appBaseUrl: getAuthConfig().appBaseUrl,
      token,
    }),
  );
  return result.ok;
}
