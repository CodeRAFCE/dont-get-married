import "server-only";
import { isValidObjectId } from "mongoose";
import { hashToken } from "@/lib/auth/tokens";
import { connectToDatabase } from "@/lib/database/connect";
import { ApiError } from "@/lib/http/responses";
import { AuthToken } from "../models/auth-token";
import { normalizeEmail, User } from "../models/user";
import { sendVerificationEmail } from "./send-verification-email";

/** Who a resend request is for: a typed email, an old link or this browser. */
export type ResendTarget =
  { email: string } | { token: string } | { userId: string | null };

const unverified = {
  status: "active" as const,
  emailVerifiedAt: { $exists: false },
};

async function findAccount(target: ResendTarget) {
  if ("email" in target) {
    return User.findOne({
      emailNormalized: normalizeEmail(target.email),
      ...unverified,
    });
  }
  if ("token" in target) {
    // Any genuine verification link, even expired or replaced, names its account.
    const record = await AuthToken.findOne({
      tokenHash: hashToken(target.token),
      purpose: "verifyEmail",
    }).lean();
    if (!record) return null;
    return User.findOne({
      _id: record.userId,
      emailNormalized: record.emailNormalized,
      ...unverified,
    });
  }
  if (!target.userId || !isValidObjectId(target.userId)) return null;
  return User.findOne({ _id: target.userId, ...unverified });
}

/**
 * Sends a new verification link when the account exists and is unverified.
 * Otherwise does nothing; the route answers 202 either way. `beforeSend`
 * applies the per-address rate limit once the address is known. A failed
 * send is reported so the screen can say the email did not go out.
 */
export async function resendVerification(
  target: ResendTarget,
  beforeSend: (emailNormalized: string) => Promise<void>,
) {
  await connectToDatabase();
  const user = await findAccount(target);
  if (!user) return;

  await beforeSend(user.emailNormalized);
  const delivered = await sendVerificationEmail(user);
  if (!delivered) {
    throw new ApiError(
      503,
      "EMAIL_UNAVAILABLE",
      "We couldn't send the email right now. Please try again in a few minutes.",
    );
  }
}
