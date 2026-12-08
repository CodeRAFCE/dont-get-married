import "server-only";
import { jwtVerify, SignJWT } from "jose";
import type { NextResponse } from "next/server";
import { getAuthConfig } from "./config";
import {
  JWT_ISSUER,
  PENDING_VERIFICATION_AUDIENCE,
  PENDING_VERIFICATION_COOKIE_NAME,
  PENDING_VERIFICATION_LIFETIME_SECONDS,
} from "./constants";

/** Sets the cookie naming the account `/verify-email` waits for. */
export async function setPendingVerificationCookie(
  response: NextResponse,
  userId: string,
) {
  const config = getAuthConfig();
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(userId)
    .setIssuer(JWT_ISSUER)
    .setAudience(PENDING_VERIFICATION_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${PENDING_VERIFICATION_LIFETIME_SECONDS}s`)
    .sign(config.jwtSecret);
  response.cookies.set(PENDING_VERIFICATION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: config.secureCookies,
    sameSite: "lax",
    path: "/",
    maxAge: PENDING_VERIFICATION_LIFETIME_SECONDS,
  });
}

/** The user id in a valid pending-verification cookie, or `null`. */
export async function readPendingVerification(
  token: string | undefined,
): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getAuthConfig().jwtSecret, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: PENDING_VERIFICATION_AUDIENCE,
      requiredClaims: ["sub", "exp"],
    });
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export function clearPendingVerificationCookie(response: NextResponse) {
  response.cookies.set(PENDING_VERIFICATION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: getAuthConfig().secureCookies,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
