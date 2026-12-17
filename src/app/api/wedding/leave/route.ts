import type { NextRequest } from "next/server";
import { leaveWeddingSchema } from "@/features/wedding/api-schemas";
import { leaveWedding } from "@/features/wedding/services/leave-wedding";
import { requireOrganizer } from "@/features/wedding/services/membership";
import { assertSameOriginJson } from "@/lib/auth/origin";
import { parseJsonBody } from "@/lib/http/parse-json";
import { handleRoute, noContent } from "@/lib/http/responses";

export const runtime = "nodejs";

/** `POST /api/wedding/leave`: an organizer gives up their own membership. */
export function POST(request: NextRequest) {
  return handleRoute(async () => {
    assertSameOriginJson(request);
    const current = await requireOrganizer(request);
    const input = await parseJsonBody(request, leaveWeddingSchema);
    await leaveWedding(current.session.user, current, input);
    return noContent();
  });
}
