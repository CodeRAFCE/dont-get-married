import "server-only";
import { isEmailVerificationRequired } from "@/lib/auth/config";
import { hashPassword } from "@/lib/auth/password";
import { connectToDatabase } from "@/lib/database/connect";
import { ApiError } from "@/lib/http/responses";
import type { RegisterInput } from "../validation";
import { normalizeEmail, User } from "../models/user";
import { sendVerificationEmail } from "./send-verification-email";

function isDuplicateKeyError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === 11000
  );
}

/**
 * Creates a password account and emails a verification link (FR-AUTH-001).
 * While verification is off, the account starts verified and no email is sent.
 * The unique index decides duplicates, so concurrent sign-ups cannot create
 * two accounts. The account exists even if the email fails to send.
 */
export async function registerAccount(input: RegisterInput) {
  await connectToDatabase();
  // The unique email index must exist before the first insert relies on it.
  await User.init();
  const passwordHash = await hashPassword(input.password);
  const verificationRequired = isEmailVerificationRequired();

  let user;
  try {
    user = await User.create({
      fullName: input.fullName,
      email: input.email,
      emailNormalized: normalizeEmail(input.email),
      passwordHash,
      ...(verificationRequired ? {} : { emailVerifiedAt: new Date() }),
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new ApiError(
        409,
        "ACCOUNT_CONFLICT",
        "We couldn't create an account with these details. If you've signed up before, log in instead or reset your password.",
      );
    }
    throw error;
  }

  const account = {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    emailVerified: !verificationRequired,
  };
  if (!verificationRequired) {
    return { user: account, verificationEmail: "skipped" as const };
  }

  const delivered = await sendVerificationEmail(user);
  return {
    user: account,
    verificationEmail: delivered ? ("sent" as const) : ("failed" as const),
  };
}
