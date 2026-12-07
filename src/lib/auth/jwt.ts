import "server-only";
import { jwtVerify, SignJWT } from "jose";
import { getAuthConfig } from "./config";
import {
  JWT_AUDIENCE,
  JWT_ISSUER,
  SESSION_LIFETIME_SECONDS,
} from "./constants";

export type SessionClaims = {
  /** User id. */
  sub: string;
  /** Login id; its digest keys the `authLogins` record. */
  jti: string;
  /** The user's `authVersion` when the token was issued. */
  ver: number;
  /** Issued at, in seconds. */
  iat: number;
  /** Expires at, in seconds. */
  exp: number;
};

export async function signSessionToken(input: {
  userId: string;
  loginId: string;
  authVersion: number;
  issuedAt?: Date;
}) {
  const { jwtSecret } = getAuthConfig();
  const iat = Math.floor((input.issuedAt ?? new Date()).getTime() / 1000);
  const exp = iat + SESSION_LIFETIME_SECONDS;

  const token = await new SignJWT({ ver: input.authVersion })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(input.userId)
    .setJti(input.loginId)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt(iat)
    .setExpirationTime(exp)
    .sign(jwtSecret);

  return { token, expiresAt: new Date(exp * 1000) };
}

/** Returns the claims of a valid token, or `null` for anything else. */
export async function verifySessionToken(
  token: string,
): Promise<SessionClaims | null> {
  const { jwtSecret } = getAuthConfig();
  try {
    const { payload } = await jwtVerify(token, jwtSecret, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      requiredClaims: ["sub", "jti", "iat", "exp"],
    });
    const { sub, jti, ver, iat, exp } = payload;
    if (
      typeof sub !== "string" ||
      typeof jti !== "string" ||
      typeof ver !== "number" ||
      !Number.isInteger(ver) ||
      typeof iat !== "number" ||
      typeof exp !== "number"
    ) {
      return null;
    }
    return { sub, jti, ver, iat, exp };
  } catch {
    return null;
  }
}
