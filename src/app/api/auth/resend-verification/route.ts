import type { NextRequest } from "next/server";
import { forgotPasswordSchema } from "@/features/auth/api-schemas";
import { AUTH_RATE_LIMITS } from "@/features/auth/rate-limits";
import { resendVerification } from "@/features/auth/services/resend-verification";
import { normalizeEmail } from "@/features/auth/models/user";
import { assertSameOriginJson } from "@/lib/auth/origin";
import { parseJsonBody } from "@/lib/http/parse-json";
import { handleRoute, jsonData } from "@/lib/http/responses";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit/rate-limit";

export const runtime = "nodejs";

/** `POST /api/auth/resend-verification`: 202 whether or not an email is sent. */
export function POST(request: NextRequest) {
  return handleRoute(async () => {
    assertSameOriginJson(request);
    await consumeRateLimit(AUTH_RATE_LIMITS.emailPerIp, clientIp(request));
    const { email } = await parseJsonBody(request, forgotPasswordSchema);
    await consumeRateLimit(
      AUTH_RATE_LIMITS.emailPerAddress,
      normalizeEmail(email),
    );
    await resendVerification(email);
    return jsonData({ status: "accepted" }, 202);
  });
}
