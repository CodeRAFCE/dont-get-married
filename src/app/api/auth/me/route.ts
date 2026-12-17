import type { NextRequest } from "next/server";
import { getAccountContext } from "@/features/auth/services/account-context";
import {
  renewSessionIfStale,
  requireSession,
} from "@/features/auth/services/session";
import { setSessionCookie } from "@/lib/auth/cookies";
import { handleRoute, jsonData } from "@/lib/http/responses";

export const runtime = "nodejs";

/**
 * `GET /api/auth/me`: the signed-in account, or 401. Renews a login that is
 * more than a day old, so active organizers stay signed in.
 */
export function GET(request: NextRequest) {
  return handleRoute(async () => {
    const session = await requireSession(request);
    const response = jsonData(await getAccountContext(session.user));
    const renewed = await renewSessionIfStale(session);
    if (renewed) setSessionCookie(response, renewed.token, renewed.expiresAt);
    return response;
  });
}
