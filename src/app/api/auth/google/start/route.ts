import { NextResponse, type NextRequest } from "next/server";
import { GOOGLE_RESULT_PARAM } from "@/features/auth/constants";
import { returnPathFrom } from "@/features/auth/format";
import { AUTH_RATE_LIMITS } from "@/features/auth/rate-limits";
import { googleAuthorizeUrl } from "@/features/auth/services/google-oauth";
import { googlePopupPage } from "@/features/auth/services/google-popup-page";
import { getAuthConfig } from "@/lib/auth/config";
import { setOAuthStateCookie } from "@/lib/auth/oauth-state";
import { generateToken } from "@/lib/auth/tokens";
import { ApiError, NO_STORE_HEADERS } from "@/lib/http/responses";
import { ROUTES } from "@/lib/routes";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit/rate-limit";

export const runtime = "nodejs";

/**
 * `GET /api/auth/google/start?intent=login|register&mode=popup|redirect&next=…`:
 * remembers a fresh state, nonce and PKCE verifier in an encrypted cookie,
 * then sends the browser to Google's consent screen.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const intent = params.get("intent") === "register" ? "register" : "login";
  const mode = params.get("mode") === "popup" ? "popup" : "redirect";

  try {
    await consumeRateLimit(AUTH_RATE_LIMITS.googlePerIp, clientIp(request));
    const state = generateToken();
    const nonce = generateToken();
    const codeVerifier = generateToken();
    const response = NextResponse.redirect(
      googleAuthorizeUrl({ state, nonce, codeVerifier }),
      { status: 302, headers: NO_STORE_HEADERS },
    );
    await setOAuthStateCookie(response, {
      state,
      nonce,
      codeVerifier,
      intent,
      mode,
      next: returnPathFrom(params.get("next")),
    });
    return response;
  } catch (error) {
    if (!(error instanceof ApiError)) {
      console.error(
        "Google sign-in start failed:",
        error instanceof Error ? error.name : "unknown",
      );
    }
    const back = new URL(
      intent === "register" ? ROUTES.register : ROUTES.login,
      getAuthConfig().appOrigin,
    );
    back.searchParams.set(GOOGLE_RESULT_PARAM, "failed");
    // A popup reports the failure to the page that opened it and closes,
    // rather than loading the sign-in form inside the popup.
    if (mode === "popup") {
      return new NextResponse(
        googlePopupPage({ status: "failed" }, back.toString()),
        {
          headers: {
            ...NO_STORE_HEADERS,
            "Content-Type": "text/html; charset=utf-8",
            "Referrer-Policy": "no-referrer",
          },
        },
      );
    }
    return NextResponse.redirect(back, {
      status: 303,
      headers: NO_STORE_HEADERS,
    });
  }
}
