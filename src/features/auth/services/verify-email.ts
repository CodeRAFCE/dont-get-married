import "server-only";
import { connectToDatabase } from "@/lib/database/connect";
import { ApiError } from "@/lib/http/responses";
import { hashToken } from "@/lib/auth/tokens";
import { ROUTES } from "@/lib/routes";
import { maskEmail } from "../format";
import { AuthToken } from "../models/auth-token";
import { User, hasVerifiedMailbox } from "../models/user";
import {
  consumeEmailToken,
  TOKEN_EXPIRED_ERROR,
  TOKEN_INVALID_ERROR,
} from "./email-tokens";

/**
 * A link that can no longer be used: "already verified" when its account is
 * confirmed, 410 with the masked address when it simply expired (so the page
 * can offer a fresh one), otherwise 404.
 */
async function explainUnusable(token: string) {
  const record = await AuthToken.findOne({
    tokenHash: hashToken(token),
    purpose: "verifyEmail",
  }).lean();
  if (!record) throw TOKEN_INVALID_ERROR();
  const user = await User.findOne({
    _id: record.userId,
    emailNormalized: record.emailNormalized,
    status: "active",
  }).lean();
  if (!user) throw TOKEN_INVALID_ERROR();
  if (hasVerifiedMailbox(user)) {
    return {
      status: "alreadyVerified" as const,
      maskedEmail: maskEmail(user.email),
      nextPath: ROUTES.login,
    };
  }
  if (!record.consumedAt && record.expiresAt <= new Date()) {
    const expired = TOKEN_EXPIRED_ERROR();
    throw new ApiError(expired.status, expired.code, expired.message, {
      details: { maskedEmail: maskEmail(user.email) },
    });
  }
  throw TOKEN_INVALID_ERROR();
}

/**
 * Uses up a verification link and marks the email verified, in one
 * transaction. The link must still match the account's current address.
 * Does not sign the user in.
 */
export async function verifyEmail(token: string) {
  const mongoose = await connectToDatabase();
  try {
    let email = "";
    await mongoose.connection.transaction(async (session) => {
      const record = await consumeEmailToken(token, "verifyEmail", session);
      const user = await User.findOne(
        {
          _id: record.userId,
          emailNormalized: record.emailNormalized,
          status: "active",
        },
        null,
        { session },
      );
      if (!user) throw TOKEN_INVALID_ERROR();
      email = user.email;
      if (!hasVerifiedMailbox(user)) {
        user.mailboxConfirmed = true;
        if (user.emailVerifiedAt) throw TOKEN_INVALID_ERROR();
        user.emailVerifiedAt = new Date();
        await user.save({ session });
      }
    });
    return {
      status: "verified" as const,
      maskedEmail: maskEmail(email),
      nextPath: ROUTES.login,
    };
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.code === "TOKEN_INVALID" || error.code === "TOKEN_EXPIRED")
    ) {
      return explainUnusable(token);
    }
    throw error;
  }
}
