import type { NextRequest } from "next/server";
import { getVerificationStatus } from "@/features/auth/services/verification-status";
import { PENDING_VERIFICATION_COOKIE_NAME } from "@/lib/auth/constants";
import { readPendingVerification } from "@/lib/auth/pending-verification";
import { handleRoute, jsonData } from "@/lib/http/responses";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit/rate-limit";
import { AUTH_RATE_LIMITS } from "@/features/auth/rate-limits";

export const runtime = "nodejs";

/**
 * `GET /api/auth/verification-status`: whether the account this browser
 * signed up (or was refused login for) has confirmed its email. 401 when
 * there is none.
 */
export function GET(request: NextRequest) {
  return handleRoute(async () => {
    await consumeRateLimit(AUTH_RATE_LIMITS.tokenPerIp, clientIp(request));
    const userId = await readPendingVerification(
      request.cookies.get(PENDING_VERIFICATION_COOKIE_NAME)?.value,
    );
    return jsonData(await getVerificationStatus(userId));
  });
}
