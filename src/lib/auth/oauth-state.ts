import "server-only";
import { createHash } from "node:crypto";
import { EncryptJWT, jwtDecrypt } from "jose";
import type { NextResponse } from "next/server";
import { getAuthConfig } from "./config";

export const OAUTH_STATE_COOKIE_NAME = "mmm_oauth";
const OAUTH_STATE_PATH = "/api/auth/google";
const OAUTH_STATE_LIFETIME_SECONDS = 10 * 60;

/** Everything the callback must check, kept in an encrypted cookie. */
export type OAuthState = {
  state: string;
  nonce: string;
  codeVerifier: string;
  intent: "login" | "register";
  mode: "popup" | "redirect";
  /** Same-site page to open afterwards, if the user was sent to log in. */
  next: string | null;
};

/** A 256-bit key derived from the JWT secret, used only for this cookie. */
function stateKey() {
  return createHash("sha256")
    .update(getAuthConfig().jwtSecret)
    .update(":oauth-state")
    .digest();
}

export async function setOAuthStateCookie(
  response: NextResponse,
  value: OAuthState,
) {
  const token = await new EncryptJWT({ ...value })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime(`${OAUTH_STATE_LIFETIME_SECONDS}s`)
    .encrypt(stateKey());
  response.cookies.set(OAUTH_STATE_COOKIE_NAME, token, {
    httpOnly: true,
    secure: getAuthConfig().secureCookies,
    sameSite: "lax",
    path: OAUTH_STATE_PATH,
    maxAge: OAUTH_STATE_LIFETIME_SECONDS,
  });
}

/** The decrypted state, or `null` when missing, expired or tampered with. */
export async function readOAuthState(
  token: string | undefined,
): Promise<OAuthState | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtDecrypt(token, stateKey());
    const { state, nonce, codeVerifier, intent, mode, next } = payload;
    if (
      typeof state !== "string" ||
      typeof nonce !== "string" ||
      typeof codeVerifier !== "string" ||
      (intent !== "login" && intent !== "register") ||
      (mode !== "popup" && mode !== "redirect")
    ) {
      return null;
    }
    return {
      state,
      nonce,
      codeVerifier,
      intent,
      mode,
      next: typeof next === "string" ? next : null,
    };
  } catch {
    return null;
  }
}

export function clearOAuthStateCookie(response: NextResponse) {
  response.cookies.set(OAUTH_STATE_COOKIE_NAME, "", {
    httpOnly: true,
    secure: getAuthConfig().secureCookies,
    sameSite: "lax",
    path: OAUTH_STATE_PATH,
    maxAge: 0,
  });
}
