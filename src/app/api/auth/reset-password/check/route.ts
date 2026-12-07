import type { NextRequest } from "next/server";
import { tokenSchema } from "@/features/auth/api-schemas";
import { AUTH_RATE_LIMITS } from "@/features/auth/rate-limits";
import { checkResetToken } from "@/features/auth/services/reset-password";
import { assertSameOriginJson } from "@/lib/auth/origin";
import { parseJsonBody } from "@/lib/http/parse-json";
import { handleRoute, jsonData } from "@/lib/http/responses";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit/rate-limit";

export const runtime = "nodejs";

/** `POST /api/auth/reset-password/check`: is this link usable? Never consumes it. */
export function POST(request: NextRequest) {
  return handleRoute(async () => {
    assertSameOriginJson(request);
    await consumeRateLimit(AUTH_RATE_LIMITS.tokenPerIp, clientIp(request));
    const { token } = await parseJsonBody(request, tokenSchema);
    return jsonData(await checkResetToken(token));
  });
}
