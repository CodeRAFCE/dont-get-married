import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { isValidObjectId, type Types } from "mongoose";
import {
  SESSION_COOKIE_NAME,
  SESSION_RENEW_AFTER_SECONDS,
} from "@/lib/auth/constants";
import {
  signSessionToken,
  verifySessionToken,
  type SessionClaims,
} from "@/lib/auth/jwt";
import { generateToken, hashToken } from "@/lib/auth/tokens";
import { connectToDatabase } from "@/lib/database/connect";
import { ApiError } from "@/lib/http/responses";
import { AuthLogin } from "../models/auth-login";
import { User, hasVerifiedMailbox, type UserFields } from "../models/user";

export type SessionUser = UserFields & { _id: Types.ObjectId };

export type Session = {
  user: SessionUser;
  claims: SessionClaims;
};

export type IssuedSessionToken = { token: string; expiresAt: Date };

/** Starts a login for one device and returns its signed cookie value. */
export async function createLogin(user: {
  _id: Types.ObjectId;
  authVersion: number;
}): Promise<IssuedSessionToken> {
  const loginId = generateToken();
  const issued = await signSessionToken({
    userId: user._id.toString(),
    loginId,
    authVersion: user.authVersion,
  });
  await AuthLogin.create({
    userId: user._id,
    jtiHash: hashToken(loginId),
    expiresAt: issued.expiresAt,
  });
  return issued;
}

/**
 * Accepts a token only if its signature and claims verify, its login is not
 * revoked or expired, and the user is active with the same `authVersion`.
 */
export async function resolveSessionToken(
  token: string | undefined,
): Promise<Session | null> {
  if (!token) return null;
  const claims = await verifySessionToken(token);
  if (!claims || !isValidObjectId(claims.sub)) return null;

  await connectToDatabase();
  const now = new Date();
  const login = await AuthLogin.findOne({
    jtiHash: hashToken(claims.jti),
    revokedAt: { $exists: false },
    expiresAt: { $gt: now },
  }).lean();
  if (!login || login.userId.toString() !== claims.sub) return null;

  const user = await User.findById(claims.sub).lean<SessionUser>();
  if (
    !user ||
    !hasVerifiedMailbox(user) ||
    user.status !== "active" ||
    user.authVersion !== claims.ver
  ) {
    return null;
  }
  return { user, claims };
}

/**
 * Sliding renewal: once a token is a day old, extend its login by another
 * full lifetime and issue a fresh token with the same login id. A revoked
 * login is never renewed.
 */
export async function renewSessionIfStale(
  session: Session,
): Promise<IssuedSessionToken | null> {
  const ageSeconds = Math.floor(Date.now() / 1000) - session.claims.iat;
  if (ageSeconds < SESSION_RENEW_AFTER_SECONDS) return null;

  const issued = await signSessionToken({
    userId: session.claims.sub,
    loginId: session.claims.jti,
    authVersion: session.claims.ver,
  });
  const renewed = await AuthLogin.updateOne(
    {
      jtiHash: hashToken(session.claims.jti),
      revokedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    },
    { $set: { expiresAt: issued.expiresAt } },
  );
  return renewed.modifiedCount === 1 ? issued : null;
}

/** Revokes the login behind a token, if it is still active. Safe to repeat. */
export async function revokeSessionToken(token: string | undefined) {
  if (!token) return;
  const claims = await verifySessionToken(token);
  if (!claims) return;
  await connectToDatabase();
  await AuthLogin.updateOne(
    { jtiHash: hashToken(claims.jti), revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } },
  );
}

export function sessionTokenFrom(request: NextRequest) {
  return request.cookies.get(SESSION_COOKIE_NAME)?.value;
}

/** For route handlers: the current session or `401 UNAUTHENTICATED`. */
export async function requireSession(request: NextRequest): Promise<Session> {
  const session = await resolveSessionToken(sessionTokenFrom(request));
  if (!session) {
    throw new ApiError(401, "UNAUTHENTICATED", "Please log in to continue.");
  }
  return session;
}

/**
 * For Server Components: the current session or `null`, memoized per render.
 * Server Components cannot set cookies, so renewal happens in route handlers.
 */
export const getCurrentSession = cache(async (): Promise<Session | null> => {
  const cookieStore = await cookies();
  return resolveSessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);
});
