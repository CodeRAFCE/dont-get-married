import "server-only";
import type { Session } from "@/features/auth/services/session";
import type { DashboardView } from "../types";

export type DashboardResult =
  | { status: "ready"; view: DashboardView }
  /** No membership yet: the organizer belongs in onboarding. */
  | { status: "no-wedding" }
  /** The membership was removed while the session was still valid. */
  | { status: "revoked" };

/**
 * The signed-in organizer's dashboard, scoped to their own wedding. The
 * wedding and membership reads arrive with the WED backend; until then every
 * account has no wedding, so /dashboard sends people to /onboarding.
 */
export async function loadDashboard(
  session: Session,
): Promise<DashboardResult> {
  void session;
  return { status: "no-wedding" };
}
