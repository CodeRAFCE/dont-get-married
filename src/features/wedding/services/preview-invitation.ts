import "server-only";
import type { SessionUser } from "@/features/auth/services/session";
import { toInvitationDto } from "./invitation-dto";
import { resolveInvitation, type InvitationRef } from "./resolve-invitation";

/**
 * Checks an invitation before the join page shows it: whether this account
 * can accept it, must leave its current wedding first, or already joined.
 */
export async function previewInvitation(user: SessionUser, ref: InvitationRef) {
  const { invite, wedding, inviterName, eligibility } = await resolveInvitation(
    user,
    ref,
  );
  return {
    eligibility,
    invitation: toInvitationDto(invite, wedding, inviterName),
  };
}
