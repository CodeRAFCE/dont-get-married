import type { NextRequest } from "next/server";
import { requireSession } from "@/features/auth/services/session";
import { listInvitationsQuerySchema } from "@/features/wedding/api-schemas";
import { listMyInvitations } from "@/features/wedding/services/list-my-invitations";
import { ApiError, handleRoute, jsonPage } from "@/lib/http/responses";

export const runtime = "nodejs";

/**
 * `GET /api/account/organizer-invitations`: pending invitations for the
 * signed-in account's verified email, whether or not it has a wedding.
 */
export function GET(request: NextRequest) {
  return handleRoute(async () => {
    const session = await requireSession(request);
    const params = request.nextUrl.searchParams;
    const query = listInvitationsQuerySchema.safeParse({
      limit: params.get("limit") ?? undefined,
      cursor: params.get("cursor") ?? undefined,
    });
    if (!query.success) {
      throw new ApiError(
        400,
        "INVALID_QUERY",
        "The page options are not valid.",
      );
    }
    const page = await listMyInvitations(session.user, query.data);
    return jsonPage(page.items, {
      limit: page.limit,
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
    });
  });
}
