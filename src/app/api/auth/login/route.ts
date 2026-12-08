import type { NextRequest } from "next/server";
import { loginSchema } from "@/features/auth/api-schemas";
import { AUTH_RATE_LIMITS } from "@/features/auth/rate-limits";
import {
  EmailNotVerifiedError,
  loginWithPassword,
} from "@/features/auth/services/login";
import { setSessionCookie } from "@/lib/auth/cookies";
import { assertSameOriginJson } from "@/lib/auth/origin";
import {
  clearPendingVerificationCookie,
  setPendingVerificationCookie,
} from "@/lib/auth/pending-verification";
import { parseJsonBody } from "@/lib/http/parse-json";
import { errorResponse, handleRoute, jsonData } from "@/lib/http/responses";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit/rate-limit";

export const runtime = "nodejs";

/** `POST /api/auth/login`: password sign-in; sets the login cookie. */
export function POST(request: NextRequest) {
  return handleRoute(async () => {
    assertSameOriginJson(request);
    const ip = clientIp(request);
    await consumeRateLimit(AUTH_RATE_LIMITS.loginPerIp, ip);
    const input = await parseJsonBody(request, loginSchema);
    try {
      const { context, session } = await loginWithPassword(input, ip);
      const response = jsonData(context);
      setSessionCookie(response, session.token, session.expiresAt);
      clearPendingVerificationCookie(response);
      return response;
    } catch (error) {
      // Let `/verify-email` wait for this account without asking again.
      if (!(error instanceof EmailNotVerifiedError)) throw error;
      const response = errorResponse(error);
      await setPendingVerificationCookie(response, error.userId);
      return response;
    }
  });
}
