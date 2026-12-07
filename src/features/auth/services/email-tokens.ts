import "server-only";
import type { ClientSession, Types } from "mongoose";
import { generateToken, hashToken } from "@/lib/auth/tokens";
import { ApiError } from "@/lib/http/responses";
import { AuthToken, type AuthTokenPurpose } from "../models/auth-token";

export const TOKEN_INVALID_ERROR = () =>
  new ApiError(
    404,
    "TOKEN_INVALID",
    "This link is not valid or has already been used.",
  );

export const TOKEN_EXPIRED_ERROR = () =>
  new ApiError(
    410,
    "TOKEN_EXPIRED",
    "This link has expired. Please request a new one.",
  );

/**
 * Creates a single-use email link and retires older unused links with the
 * same purpose, so only the newest email works. Returns the raw token, which
 * belongs only in the email.
 */
export async function issueEmailToken(input: {
  userId: Types.ObjectId;
  emailNormalized: string;
  purpose: AuthTokenPurpose;
  lifetimeMs: number;
}) {
  const now = new Date();
  await AuthToken.updateMany(
    {
      userId: input.userId,
      purpose: input.purpose,
      consumedAt: { $exists: false },
    },
    { $set: { consumedAt: now } },
  );

  const token = generateToken();
  await AuthToken.create({
    userId: input.userId,
    purpose: input.purpose,
    tokenHash: hashToken(token),
    emailNormalized: input.emailNormalized,
    expiresAt: new Date(now.getTime() + input.lifetimeMs),
  });
  return token;
}

/** Throws the right 404/410 for a token that cannot be used. */
async function throwUnusable(tokenHash: string, purpose: AuthTokenPurpose) {
  const record = await AuthToken.findOne({ tokenHash, purpose }).lean();
  if (record && !record.consumedAt && record.expiresAt <= new Date()) {
    throw TOKEN_EXPIRED_ERROR();
  }
  throw TOKEN_INVALID_ERROR();
}

/** Looks up a usable token without consuming it. */
export async function findUsableEmailToken(
  token: string,
  purpose: AuthTokenPurpose,
) {
  const tokenHash = hashToken(token);
  const record = await AuthToken.findOne({
    tokenHash,
    purpose,
    consumedAt: { $exists: false },
    expiresAt: { $gt: new Date() },
  }).lean();
  if (!record) await throwUnusable(tokenHash, purpose);
  return record!;
}

/**
 * Marks a token used with one conditional update, so two concurrent requests
 * cannot both succeed. Run inside the transaction that applies its effect.
 */
export async function consumeEmailToken(
  token: string,
  purpose: AuthTokenPurpose,
  session: ClientSession,
) {
  const tokenHash = hashToken(token);
  const now = new Date();
  const record = await AuthToken.findOneAndUpdate(
    {
      tokenHash,
      purpose,
      consumedAt: { $exists: false },
      expiresAt: { $gt: now },
    },
    { $set: { consumedAt: now } },
    { session, returnDocument: "after", lean: true },
  );
  if (!record) await throwUnusable(tokenHash, purpose);
  return record!;
}
