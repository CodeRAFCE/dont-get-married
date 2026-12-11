import type { NextRequest } from "next/server";
import { archiveWeddingSchema } from "@/features/wedding/api-schemas";
import { archiveWedding } from "@/features/wedding/services/archive-wedding";
import { requireOrganizer } from "@/features/wedding/services/membership";
import { assertSameOriginJson } from "@/lib/auth/origin";
import { parseJsonBody } from "@/lib/http/parse-json";
import { handleRoute, noContent } from "@/lib/http/responses";

export const runtime = "nodejs";

/** `POST /api/wedding/archive`: an admin removes the reviewed wedding. */
export function POST(request: NextRequest) {
  return handleRoute(async () => {
    assertSameOriginJson(request);
    const current = await requireOrganizer(request, { role: "admin" });
    const input = await parseJsonBody(request, archiveWeddingSchema);
    await archiveWedding(current.session.user, current, input);
    return noContent();
  });
}
