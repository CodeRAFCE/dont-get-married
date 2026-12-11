import type { NextRequest } from "next/server";
import { requireSession } from "@/features/auth/services/session";
import { acceptInvitation } from "@/features/wedding/services/accept-invitation";
import { acceptInvitationSchema } from "@/features/wedding/api-schemas";
import { WEDDING_RATE_LIMITS } from "@/features/wedding/rate-limits";
import { assertSameOriginJson } from "@/lib/auth/origin";
import { parseJsonBody } from "@/lib/http/parse-json";
import { handleRoute, jsonData } from "@/lib/http/responses";
import { consumeRateLimit } from "@/lib/rate-limit/rate-limit";

export const runtime = "nodejs";

/**
 * `POST /api/organizer-invitations/accept`
 * Accepts an organizer invitation for the signed-in user.
 * Not gated by ORGANIZER_INVITATIONS_AVAILABLE: no invitations can exist while sending is gated.
 */
export function POST(request: NextRequest) {
  return handleRoute(async () => {
    assertSameOriginJson(request);
    const session = await requireSession(request);
    const { user } = session;

    await consumeRateLimit(
      WEDDING_RATE_LIMITS.acceptPerUser,
      user._id.toString(),
    );

    const input = await parseJsonBody(request, acceptInvitationSchema);
    const result = await acceptInvitation(user, input);
    return jsonData(result);
  });
}
