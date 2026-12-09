import "server-only";
import { connectToDatabase } from "@/lib/database/connect";
import { AuthLogin } from "../models/auth-login";
import { hasVerifiedMailbox, normalizeEmail, User } from "../models/user";
import type { GoogleProfile } from "./google-oauth";
import { createLogin, type IssuedSessionToken } from "./session";
import { getAccountContext, type AccountContext } from "./account-context";

export type GoogleSignInResult =
  | { ok: true; context: AccountContext; session: IssuedSessionToken }
  | { ok: false; result: "failed" | "account-exists" };

function isDuplicateKeyError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === 11000
  );
}

/**
 * Attaches a Google identity to the account that owns the same email
 * (changed 8 Dec 2026: password and Google sign-in work in both directions).
 * Google has proven inbox control, so the email becomes verified.
 *
 * If the email was never verified, whoever set the password may not own the
 * inbox (account pre-hijacking). Then the password is dropped and every login
 * revoked, so only the Google owner keeps access; they can set a new password
 * through forgot-password. A verified account keeps its password and logins.
 */
async function linkGoogleToEmailAccount(
  emailNormalized: string,
  subject: string,
) {
  const user = await User.findOne({ emailNormalized });
  if (!user) return null;
  if (user.googleSubject) {
    // Already linked to a different Google account: never replace it.
    return user.googleSubject === subject ? user : "conflict";
  }

  const now = new Date();
  const unverified = !hasVerifiedMailbox(user);
  const linked = await User.findOneAndUpdate(
    { _id: user._id, googleSubject: { $exists: false } },
    unverified
      ? {
          $set: {
            googleSubject: subject,
            emailVerifiedAt: now,
            mailboxConfirmed: true,
          },
          $unset: { passwordHash: "" },
          $inc: { authVersion: 1 },
        }
      : { $set: { googleSubject: subject } },
    { returnDocument: "after" },
  );
  if (!linked) {
    // Another request linked it first.
    return User.findOne({ googleSubject: subject });
  }
  if (unverified) {
    await AuthLogin.updateMany(
      { userId: linked._id, revokedAt: { $exists: false } },
      { $set: { revokedAt: now } },
    );
  }
  return linked;
}

/**
 * Signs in with a verified Google identity (FR-AUTH-002). The Google subject
 * is the identity. An existing account with the same email is linked; a new
 * email gets a new, verified account without a password.
 */
export async function signInWithGoogle(
  profile: GoogleProfile,
): Promise<GoogleSignInResult> {
  if (!profile.emailVerified) return { ok: false, result: "failed" };
  await connectToDatabase();
  await User.init();

  let user = await User.findOne({ googleSubject: profile.subject });
  if (!user) {
    const emailNormalized = normalizeEmail(profile.email);
    const linked = await linkGoogleToEmailAccount(
      emailNormalized,
      profile.subject,
    );
    if (linked === "conflict") return { ok: false, result: "account-exists" };
    user = linked;
  }
  if (!user) {
    try {
      user = await User.create({
        fullName: profile.name ?? profile.email.split("@")[0],
        email: profile.email,
        emailNormalized: normalizeEmail(profile.email),
        googleSubject: profile.subject,
        emailVerifiedAt: new Date(),
        mailboxConfirmed: true,
      });
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
      // A concurrent request created or linked the account first.
      user = await User.findOne({ googleSubject: profile.subject });
      if (!user) return { ok: false, result: "account-exists" };
    }
  }

  if (user.status !== "active") return { ok: false, result: "failed" };
  if (!hasVerifiedMailbox(user)) {
    // A legacy linked password and its sessions may predate mailbox proof.
    const confirmed = await User.findOneAndUpdate(
      {
        _id: user._id,
        googleSubject: profile.subject,
        mailboxConfirmed: { $ne: true },
      },
      {
        $set: { mailboxConfirmed: true, emailVerifiedAt: new Date() },
        $unset: { passwordHash: "" },
        $inc: { authVersion: 1 },
      },
      { returnDocument: "after" },
    );
    user = confirmed ?? (await User.findById(user._id));
    if (!user || !hasVerifiedMailbox(user) || user.status !== "active")
      return { ok: false, result: "failed" };
  }
  const session = await createLogin(user);
  return { ok: true, context: await getAccountContext(user), session };
}
