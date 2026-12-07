import type { NextRequest } from "next/server";
import { registerSchema } from "@/features/auth/api-schemas";
import { AUTH_RATE_LIMITS } from "@/features/auth/rate-limits";
import { registerAccount } from "@/features/auth/services/register";
import { assertSameOriginJson } from "@/lib/auth/origin";
import { parseJsonBody } from "@/lib/http/parse-json";
import { handleRoute, jsonData } from "@/lib/http/responses";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit/rate-limit";

export const runtime = "nodejs";

/** `POST /api/auth/register`: create a password account (FR-AUTH-001). */
export function POST(request: NextRequest) {
  return handleRoute(async () => {
    assertSameOriginJson(request);
    await consumeRateLimit(AUTH_RATE_LIMITS.registerPerIp, clientIp(request));
    const input = await parseJsonBody(request, registerSchema);
    return jsonData(await registerAccount(input), 201);
  });
}
