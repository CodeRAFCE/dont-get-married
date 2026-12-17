import type { NextRequest } from "next/server";
import { sendInvitationSchema } from "@/features/wedding/api-schemas";
import { WEDDING_RATE_LIMITS } from "@/features/wedding/rate-limits";
import { requireOrganizer } from "@/features/wedding/services/membership";
import { sendOrganizerInvitation } from "@/features/wedding/services/send-organizer-invitation";
import { assertSameOriginJson } from "@/lib/auth/origin";
import { parseJsonBody } from "@/lib/http/parse-json";
import { handleRoute, jsonData } from "@/lib/http/responses";
import { consumeRateLimit } from "@/lib/rate-limit/rate-limit";

export const runtime = "nodejs";

/** `POST /api/organizer-invitations`: an admin invites an organizer by email. */
export function POST(request: NextRequest) {
  return handleRoute(async () => {
    assertSameOriginJson(request);
    const current = await requireOrganizer(request, { role: "admin" });
    const { user } = current.session;
    await consumeRateLimit(
      WEDDING_RATE_LIMITS.invitePerAdmin,
      user._id.toString(),
    );
    const input = await parseJsonBody(request, sendInvitationSchema);
    const { invitation, created } = await sendOrganizerInvitation(
      user,
      current,
      input,
    );
    return jsonData(invitation, created ? 201 : 200);
  });
}
