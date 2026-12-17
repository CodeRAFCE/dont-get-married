import "server-only";
import type { Types } from "mongoose";
import type { OrganizerRole } from "../constants";
import { coupleLabel } from "../title";

/** The invitation fields the DTO reads. */
type InviteSource = {
  _id: Types.ObjectId;
  role: OrganizerRole;
  expiresAt: Date;
  createdAt: Date;
};

/** The wedding fields the DTO reads. */
type WeddingSource = {
  partnerOneName: string;
  partnerTwoName: string;
  weddingDate: string;
  location?: string | null;
};

/**
 * One invitation as the list and preview APIs return it (docs/API-DESIGN.md
 * §3.1). Matches what the join-wedding client's `toInvitation` reads.
 */
export type InvitationDto = {
  id: string;
  role: OrganizerRole;
  expiresAt: string;
  createdAt: string;
  invitedBy: { fullName: string };
  wedding: { coupleLabel: string; weddingDate: string; location?: string };
};

export function toInvitationDto(
  invite: InviteSource,
  wedding: WeddingSource,
  inviterName: string,
): InvitationDto {
  return {
    id: invite._id.toString(),
    role: invite.role,
    expiresAt: invite.expiresAt.toISOString(),
    createdAt: invite.createdAt.toISOString(),
    invitedBy: { fullName: inviterName },
    wedding: {
      coupleLabel: coupleLabel(wedding),
      weddingDate: wedding.weddingDate,
      ...(wedding.location ? { location: wedding.location } : {}),
    },
  };
}
