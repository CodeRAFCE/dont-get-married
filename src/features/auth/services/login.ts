import "server-only";
import { hasVerifiedMailbox } from "@/features/auth/models/user";
import { verifyAgainstDummy, verifyPassword } from "@/lib/auth/password";
import { connectToDatabase } from "@/lib/database/connect";
import { ApiError } from "@/lib/http/responses";
import {
  assertUnderRateLimit,
  recordRateLimitHit,
} from "@/lib/rate-limit/rate-limit";
import type { LoginInput } from "../validation";
import { normalizeEmail, User } from "../models/user";
import { AUTH_RATE_LIMITS } from "../rate-limits";
import { getAccountContext } from "./account-context";
import { createLogin } from "./session";

const invalidCredentials = () =>
  new ApiError(
    401,
    "INVALID_CREDENTIALS",
    "The email or password is incorrect.",
  );

/** 403 for a correct password on an unverified account; names the account. */
export class EmailNotVerifiedError extends ApiError {
  constructor(readonly userId: string) {
    super(
      403,
      "EMAIL_NOT_VERIFIED",
      "Please verify your email first. Open the link we sent to finish setting up your account.",
    );
  }
}

/**
 * Password sign-in (FR-AUTH-002). Unknown emails, disabled accounts and wrong
 * passwords give the same 401 in about the same time. A correct password on
 * an unverified account gives 403 without a session.
 */
export async function loginWithPassword(input: LoginInput, ip: string) {
  await connectToDatabase();
  const emailNormalized = normalizeEmail(input.email);
  const failureKey = `${emailNormalized}|${ip}`;
  await assertUnderRateLimit(AUTH_RATE_LIMITS.loginFailures, failureKey);

  const user = await User.findOne({ emailNormalized });
  const passwordOk = user?.passwordHash
    ? await verifyPassword(user.passwordHash, input.password)
    : await verifyAgainstDummy(input.password);

  if (!user || !passwordOk || user.status !== "active") {
    await recordRateLimitHit(AUTH_RATE_LIMITS.loginFailures, failureKey);
    throw invalidCredentials();
  }

  if (!hasVerifiedMailbox(user)) {
    if (user.emailVerifiedAt) {
      throw new ApiError(
        403,
        "PASSWORD_RESET_REQUIRED",
        "Reset your password by email to confirm your account.",
      );
    }
    throw new EmailNotVerifiedError(user._id.toString());
  }

  const session = await createLogin(user);
  return { context: await getAccountContext(user), session };
}
