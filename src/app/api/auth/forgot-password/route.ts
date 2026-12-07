import type { NextRequest } from "next/server";
import { forgotPasswordSchema } from "@/features/auth/api-schemas";
import { AUTH_RATE_LIMITS } from "@/features/auth/rate-limits";
import { requestPasswordReset } from "@/features/auth/services/forgot-password";
import { normalizeEmail } from "@/features/auth/models/user";
import { assertSameOriginJson } from "@/lib/auth/origin";
import { parseJsonBody } from "@/lib/http/parse-json";
import { handleRoute, jsonData } from "@/lib/http/responses";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit/rate-limit";

export const runtime = "nodejs";

/**
 * `POST /api/auth/forgot-password`: the same 202 for every address, so the
 * reply never reveals whether an account exists (FR-AUTH-003).
 */
export function POST(request: NextRequest) {
  return handleRoute(async () => {
    assertSameOriginJson(request);
    await consumeRateLimit(AUTH_RATE_LIMITS.emailPerIp, clientIp(request));
    const { email } = await parseJsonBody(request, forgotPasswordSchema);
    await consumeRateLimit(
      AUTH_RATE_LIMITS.emailPerAddress,
      normalizeEmail(email),
    );
    await requestPasswordReset(email);
    return jsonData({ status: "accepted" }, 202);
  });
}
