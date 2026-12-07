import "server-only";
import { connectToDatabase } from "@/lib/database/connect";
import { ROUTES } from "@/lib/routes";
import { User } from "../models/user";
import { consumeEmailToken, TOKEN_INVALID_ERROR } from "./email-tokens";

/**
 * Uses up a verification link and marks the email verified, in one
 * transaction. The link must still match the account's current address.
 * Does not sign the user in.
 */
export async function verifyEmail(token: string) {
  const mongoose = await connectToDatabase();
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
    if (!user.emailVerifiedAt) {
      user.emailVerifiedAt = new Date();
      await user.save({ session });
    }
  });
  return { status: "verified" as const, nextPath: ROUTES.login };
}
