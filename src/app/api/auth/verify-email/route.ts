import type { NextRequest } from "next/server";
import { tokenSchema } from "@/features/auth/api-schemas";
import { AUTH_RATE_LIMITS } from "@/features/auth/rate-limits";
import { verifyEmail } from "@/features/auth/services/verify-email";
import { assertSameOriginJson } from "@/lib/auth/origin";
import { parseJsonBody } from "@/lib/http/parse-json";
import { handleRoute, jsonData } from "@/lib/http/responses";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit/rate-limit";

export const runtime = "nodejs";

/** `POST /api/auth/verify-email`: use up a verification link. */
export function POST(request: NextRequest) {
  return handleRoute(async () => {
    assertSameOriginJson(request);
    await consumeRateLimit(AUTH_RATE_LIMITS.tokenPerIp, clientIp(request));
    const { token } = await parseJsonBody(request, tokenSchema);
    return jsonData(await verifyEmail(token));
  });
}
