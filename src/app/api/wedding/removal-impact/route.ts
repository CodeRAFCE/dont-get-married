import type { NextRequest } from "next/server";
import { requireOrganizer } from "@/features/wedding/services/membership";
import { getRemovalImpact } from "@/features/wedding/services/removal-impact";
import { handleRoute, jsonData } from "@/lib/http/responses";

export const runtime = "nodejs";

/** `GET /api/wedding/removal-impact`: what removing the wedding affects. */
export function GET(request: NextRequest) {
  return handleRoute(async () => {
    const current = await requireOrganizer(request, { role: "admin" });
    return jsonData(await getRemovalImpact(current));
  });
}
