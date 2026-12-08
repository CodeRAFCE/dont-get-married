import { NextResponse, type NextRequest } from "next/server";
import { GOOGLE_RESULT_PARAM } from "@/features/auth/constants";
import { AUTH_RATE_LIMITS } from "@/features/auth/rate-limits";
import { fetchGoogleProfile } from "@/features/auth/services/google-oauth";
import {
  googlePopupPage,
  type GooglePopupMessage,
} from "@/features/auth/services/google-popup-page";
import { signInWithGoogle } from "@/features/auth/services/google-sign-in";
import { getAuthConfig } from "@/lib/auth/config";
import { setSessionCookie } from "@/lib/auth/cookies";
import {
  clearOAuthStateCookie,
  OAUTH_STATE_COOKIE_NAME,
  readOAuthState,
  type OAuthState,
} from "@/lib/auth/oauth-state";
import { clearPendingVerificationCookie } from "@/lib/auth/pending-verification";
import { NO_STORE_HEADERS } from "@/lib/http/responses";
import { ROUTES } from "@/lib/routes";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit/rate-limit";

export const runtime = "nodejs";

type Outcome =
  | {
      message: Extract<GooglePopupMessage, { status: "success" }>;
      session: { token: string; expiresAt: Date };
    }
  | { message: Exclude<GooglePopupMessage, { status: "success" }> };

async function resolve(
  request: NextRequest,
  saved: OAuthState | null,
): Promise<Outcome> {
  const params = request.nextUrl.searchParams;
  if (!saved || params.get("state") !== saved.state) {
    return { message: { status: "failed" } };
  }
  if (params.get("error")) {
    return {
      message: {
        status:
          params.get("error") === "access_denied" ? "cancelled" : "failed",
      },
    };
  }
  const code = params.get("code");
  if (!code) return { message: { status: "failed" } };

  await consumeRateLimit(AUTH_RATE_LIMITS.googlePerIp, clientIp(request));
  const profile = await fetchGoogleProfile({
    code,
    codeVerifier: saved.codeVerifier,
    nonce: saved.nonce,
  });
  if (!profile) return { message: { status: "failed" } };

  const result = await signInWithGoogle(profile);
  if (!result.ok) return { message: { status: result.result } };
  return {
    message: {
      status: "success",
      nextPath: saved.next ?? result.context.nextPath,
    },
    session: result.session,
  };
}

/**
 * `GET /api/auth/google/callback`: checks the state, exchanges the code,
 * verifies the ID token and signs in. A popup gets a small page that reports
 * back and closes; a full-page sign-in is redirected.
 */
export async function GET(request: NextRequest) {
  const saved = await readOAuthState(
    request.cookies.get(OAUTH_STATE_COOKIE_NAME)?.value,
  );
  let outcome: Outcome;
  try {
    outcome = await resolve(request, saved);
  } catch (error) {
    console.error(
      "Google sign-in failed:",
      error instanceof Error ? error.name : "unknown",
    );
    outcome = { message: { status: "failed" } };
  }

  const { appOrigin } = getAuthConfig();
  const target =
    outcome.message.status === "success"
      ? new URL(outcome.message.nextPath, appOrigin)
      : new URL(
          saved?.intent === "register" ? ROUTES.register : ROUTES.login,
          appOrigin,
        );
  if (outcome.message.status !== "success") {
    target.searchParams.set(GOOGLE_RESULT_PARAM, outcome.message.status);
  }

  const response =
    saved?.mode === "popup"
      ? new NextResponse(googlePopupPage(outcome.message, target.toString()), {
          headers: {
            ...NO_STORE_HEADERS,
            "Content-Type": "text/html; charset=utf-8",
            "Referrer-Policy": "no-referrer",
          },
        })
      : NextResponse.redirect(target, {
          status: 303,
          headers: NO_STORE_HEADERS,
        });

  clearOAuthStateCookie(response);
  if ("session" in outcome) {
    setSessionCookie(
      response,
      outcome.session.token,
      outcome.session.expiresAt,
    );
    clearPendingVerificationCookie(response);
  }
  return response;
}
