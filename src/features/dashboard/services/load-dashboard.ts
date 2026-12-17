import "server-only";
import type { Session } from "@/features/auth/services/session";
import { getCurrentMembership } from "@/features/wedding/services/membership";
import type { DashboardView } from "../types";

export type DashboardResult =
  | { status: "ready"; view: DashboardView }
  /** No membership yet: the organizer belongs in onboarding. */
  | { status: "no-wedding" }
  /** The membership was removed while the session was still valid. */
  | { status: "revoked" };

/**
 * The signed-in organizer's dashboard, scoped to their own wedding: the
 * wedding is found through their membership, never from the request. Without
 * a membership there is no wedding to show, so /dashboard sends them to
 * /onboarding. `revoked` stays reserved for removal, which arrives later.
 */
export async function loadDashboard(
  session: Session,
): Promise<DashboardResult> {
  const current = await getCurrentMembership(session.user._id);
  if (!current) return { status: "no-wedding" };

  const { wedding, membership } = current;
  return {
    status: "ready",
    view: {
      wedding: {
        partnerOneName: wedding.partnerOneName,
        partnerTwoName: wedding.partnerTwoName,
        weddingDate: wedding.weddingDate,
        ...(wedding.location ? { location: wedding.location } : {}),
        title: wedding.title,
        timezone: wedding.timezone,
      },
      me: {
        fullName: session.user.fullName,
        email: session.user.email,
        role: membership.role,
      },
      // The event list and its count arrive with EVT.
      activeEventCount: 0,
    },
  };
}
