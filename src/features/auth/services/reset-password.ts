import "server-only";
import { hashPassword } from "@/lib/auth/password";
import { connectToDatabase } from "@/lib/database/connect";
import { ROUTES } from "@/lib/routes";
import { AuthLogin } from "../models/auth-login";
import { User } from "../models/user";
import {
  consumeEmailToken,
  findUsableEmailToken,
  TOKEN_INVALID_ERROR,
} from "./email-tokens";

async function findResetUser(record: {
  userId: unknown;
  emailNormalized: string;
}) {
  const user = await User.findOne({
    _id: record.userId,
    emailNormalized: record.emailNormalized,
    status: "active",
  }).lean();
  if (!user) throw TOKEN_INVALID_ERROR();
  return user;
}

/**
 * Checks a reset link without using it up, so opening the email (or a
 * scanner opening it) never spends the link. Returns the account email for
 * the reset screen.
 */
export async function checkResetToken(token: string) {
  await connectToDatabase();
  const record = await findUsableEmailToken(token, "resetPassword");
  const user = await findResetUser(record);
  return { status: "valid" as const, email: user.email };
}

/**
 * Uses up the link and sets the new password in one transaction. Bumping
 * `authVersion` and revoking every login signs the account out everywhere.
 * The link proves inbox control, so it also verifies the email.
 */
export async function resetPassword(token: string, password: string) {
  const mongoose = await connectToDatabase();
  // Hash before the transaction so the slow step does not hold it open.
  const passwordHash = await hashPassword(password);

  await mongoose.connection.transaction(async (session) => {
    const record = await consumeEmailToken(token, "resetPassword", session);
    const now = new Date();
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
    user.passwordHash = passwordHash;
    user.authVersion += 1;
    user.emailVerifiedAt = now;
    user.mailboxConfirmed = true;
    await user.save({ session });

    await AuthLogin.updateMany(
      { userId: record.userId, revokedAt: { $exists: false } },
      { $set: { revokedAt: now } },
      { session },
    );
  });

  return { status: "passwordUpdated" as const, nextPath: ROUTES.login };
}
