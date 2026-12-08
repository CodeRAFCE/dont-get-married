import type { NextRequest } from "next/server";
import { resendVerificationSchema } from "@/features/auth/api-schemas";
import { AUTH_RATE_LIMITS } from "@/features/auth/rate-limits";
import {
  resendVerification,
  type ResendTarget,
} from "@/features/auth/services/resend-verification";
import { PENDING_VERIFICATION_COOKIE_NAME } from "@/lib/auth/constants";
import { assertSameOriginJson } from "@/lib/auth/origin";
import { readPendingVerification } from "@/lib/auth/pending-verification";
import { parseJsonBody } from "@/lib/http/parse-json";
import { handleRoute, jsonData } from "@/lib/http/responses";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit/rate-limit";

export const runtime = "nodejs";

/**
 * `POST /api/auth/resend-verification`: `{email}`, `{token}` (an old link) or
 * `{}` (the account this browser is waiting on). 202 whether or not an email
 * is sent.
 */
export function POST(request: NextRequest) {
  return handleRoute(async () => {
    assertSameOriginJson(request);
    await consumeRateLimit(AUTH_RATE_LIMITS.emailPerIp, clientIp(request));
    const input = await parseJsonBody(request, resendVerificationSchema);
    const target: ResendTarget =
      "email" in input
        ? { email: input.email }
        : "token" in input
          ? { token: input.token }
          : {
              userId: await readPendingVerification(
                request.cookies.get(PENDING_VERIFICATION_COOKIE_NAME)?.value,
              ),
            };
    await resendVerification(target, (emailNormalized) =>
      consumeRateLimit(AUTH_RATE_LIMITS.emailPerAddress, emailNormalized),
    );
    return jsonData({ status: "accepted" }, 202);
  });
}
