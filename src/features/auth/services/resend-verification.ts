import "server-only";
import { connectToDatabase } from "@/lib/database/connect";
import { ApiError } from "@/lib/http/responses";
import { normalizeEmail, User } from "../models/user";
import { sendVerificationEmail } from "./send-verification-email";

/**
 * Sends a new verification link when the account exists and is unverified.
 * Otherwise does nothing; the route answers 202 either way. A failed send is
 * reported so the screen can say the email did not go out.
 */
export async function resendVerification(email: string) {
  await connectToDatabase();
  const user = await User.findOne({
    emailNormalized: normalizeEmail(email),
    status: "active",
    emailVerifiedAt: { $exists: false },
  });
  if (!user) return;

  const delivered = await sendVerificationEmail(user);
  if (!delivered) {
    throw new ApiError(
      503,
      "EMAIL_UNAVAILABLE",
      "We couldn't send the email right now. Please try again in a few minutes.",
    );
  }
}
