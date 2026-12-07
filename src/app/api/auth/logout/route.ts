import type { NextRequest } from "next/server";
import {
  revokeSessionToken,
  sessionTokenFrom,
} from "@/features/auth/services/session";
import { clearSessionCookie } from "@/lib/auth/cookies";
import { assertSameOrigin } from "@/lib/auth/origin";
import { handleRoute, noContent } from "@/lib/http/responses";

export const runtime = "nodejs";

/**
 * `POST /api/auth/logout`: revokes this device's login on the server and
 * deletes the cookie. Always 204, so repeating it is safe.
 */
export function POST(request: NextRequest) {
  return handleRoute(async () => {
    assertSameOrigin(request);
    await revokeSessionToken(sessionTokenFrom(request));
    const response = noContent();
    clearSessionCookie(response);
    return response;
  });
}
