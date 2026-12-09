import type { NextRequest } from "next/server";
import {
  createWeddingSchema,
  updateWeddingSchema,
} from "@/features/wedding/api-schemas";
import { requireSession } from "@/features/auth/services/session";
import { createWedding } from "@/features/wedding/services/create-wedding";
import { requireOrganizer } from "@/features/wedding/services/membership";
import { updateWedding } from "@/features/wedding/services/update-wedding";
import { assertSameOriginJson } from "@/lib/auth/origin";
import { parseJsonBody } from "@/lib/http/parse-json";
import { handleRoute, jsonData } from "@/lib/http/responses";

export const runtime = "nodejs";

/** `POST /api/wedding`: create the caller's wedding and make them admin. */
export function POST(request: NextRequest) {
  return handleRoute(async () => {
    assertSameOriginJson(request);
    const session = await requireSession(request);
    const input = await parseJsonBody(request, createWeddingSchema);
    return jsonData(await createWedding(session.user, input), 201);
  });
}

/** `PATCH /api/wedding`: an admin updates their wedding's details. */
export function PATCH(request: NextRequest) {
  return handleRoute(async () => {
    assertSameOriginJson(request);
    const current = await requireOrganizer(request, { role: "admin" });
    const input = await parseJsonBody(request, updateWeddingSchema);
    return jsonData(await updateWedding(current.session.user, current, input));
  });
}
