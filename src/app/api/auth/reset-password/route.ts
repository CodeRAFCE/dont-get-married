import type { NextRequest } from "next/server";
import { resetPasswordRequestSchema } from "@/features/auth/api-schemas";
import { AUTH_RATE_LIMITS } from "@/features/auth/rate-limits";
import { resetPassword } from "@/features/auth/services/reset-password";
import { assertSameOriginJson } from "@/lib/auth/origin";
import { parseJsonBody } from "@/lib/http/parse-json";
import { handleRoute, jsonData } from "@/lib/http/responses";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit/rate-limit";

export const runtime = "nodejs";

/**
 * `POST /api/auth/reset-password`: use up the link, set the new password and
 * sign the account out on every device.
 */
export function POST(request: NextRequest) {
  return handleRoute(async () => {
    assertSameOriginJson(request);
    await consumeRateLimit(AUTH_RATE_LIMITS.tokenPerIp, clientIp(request));
    const { token, password } = await parseJsonBody(
      request,
      resetPasswordRequestSchema,
    );
    return jsonData(await resetPassword(token, password));
  });
}
