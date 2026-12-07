import type { NextRequest } from "next/server";
import { loginSchema } from "@/features/auth/api-schemas";
import { AUTH_RATE_LIMITS } from "@/features/auth/rate-limits";
import { loginWithPassword } from "@/features/auth/services/login";
import { setSessionCookie } from "@/lib/auth/cookies";
import { assertSameOriginJson } from "@/lib/auth/origin";
import { parseJsonBody } from "@/lib/http/parse-json";
import { handleRoute, jsonData } from "@/lib/http/responses";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit/rate-limit";

export const runtime = "nodejs";

/** `POST /api/auth/login`: password sign-in; sets the login cookie. */
export function POST(request: NextRequest) {
  return handleRoute(async () => {
    assertSameOriginJson(request);
    const ip = clientIp(request);
    await consumeRateLimit(AUTH_RATE_LIMITS.loginPerIp, ip);
    const input = await parseJsonBody(request, loginSchema);
    const { context, session } = await loginWithPassword(input, ip);

    const response = jsonData(context);
    setSessionCookie(response, session.token, session.expiresAt);
    return response;
  });
}
