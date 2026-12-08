import "server-only";
import { createHash } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { getGoogleConfig } from "@/lib/auth/google-config";

/**
 * The only code that talks to Google: builds the consent URL, exchanges the
 * code and checks the ID token. Tests replace this module. Google access and
 * refresh tokens are never kept.
 */

const AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
const TOKEN_TIMEOUT_MS = 8_000;

const googleKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);

export type GoogleProfile = {
  /** Stable Google account id (`sub`); the identity, not the email. */
  subject: string;
  email: string;
  emailVerified: boolean;
  name: string | null;
};

export function codeChallengeFor(codeVerifier: string) {
  return createHash("sha256").update(codeVerifier).digest("base64url");
}

export function googleAuthorizeUrl(input: {
  state: string;
  nonce: string;
  codeVerifier: string;
}) {
  const { clientId, redirectUri } = getGoogleConfig();
  const url = new URL(AUTHORIZE_URL);
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state: input.state,
    nonce: input.nonce,
    code_challenge: codeChallengeFor(input.codeVerifier),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return url.toString();
}

/** Exchanges the code and returns the verified profile, or `null`. */
export async function fetchGoogleProfile(input: {
  code: string;
  codeVerifier: string;
  nonce: string;
}): Promise<GoogleProfile | null> {
  const { clientId, clientSecret, redirectUri } = getGoogleConfig();
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: input.code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
      code_verifier: input.codeVerifier,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(TOKEN_TIMEOUT_MS),
  });
  if (!response.ok) return null;
  const body: unknown = await response.json();
  const idToken =
    body && typeof body === "object" && "id_token" in body
      ? (body as { id_token: unknown }).id_token
      : null;
  if (typeof idToken !== "string") return null;

  try {
    const { payload } = await jwtVerify(idToken, googleKeys, {
      issuer: GOOGLE_ISSUERS,
      audience: clientId,
      requiredClaims: ["sub", "email", "exp"],
    });
    if (payload.nonce !== input.nonce) return null;
    const { sub, email, email_verified: verified, name } = payload;
    if (typeof sub !== "string" || typeof email !== "string") return null;
    return {
      subject: sub,
      email,
      emailVerified: verified === true,
      name: typeof name === "string" && name.trim() ? name.trim() : null,
    };
  } catch {
    return null;
  }
}
