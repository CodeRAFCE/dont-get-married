import "server-only";
import { isValidObjectId } from "mongoose";
import { maskEmail } from "@/features/auth/format";
import { hasVerifiedMailbox, User } from "@/features/auth/models/user";
import type { SessionUser } from "@/features/auth/services/session";
import { hashToken } from "@/lib/auth/tokens";
import { connectToDatabase } from "@/lib/database/connect";
import { ApiError } from "@/lib/http/responses";
import {
  OrganizerInvite,
  type OrganizerInviteRecord,
} from "../models/organizer-invite";
import { Wedding, type WeddingRecord } from "../models/wedding";
import { getCurrentMembership, type CurrentMembership } from "./membership";

export type InvitationRef = { token: string } | { inviteId: string };

export type Eligibility = "canAccept" | "mustDepart" | "alreadyJoined";

export type ResolvedInvitation = {
  invite: OrganizerInviteRecord;
  wedding: WeddingRecord;
  inviterName: string;
  eligibility: Eligibility;
  current: CurrentMembership | null;
};

const notFound = () =>
  new ApiError(404, "INVITATION_NOT_FOUND", "This invitation can't be used.");

/**
 * Checks an invitation for the signed-in account, for preview and accept
 * (docs/API-DESIGN.md §3). No error carries wedding details: a token sent to
 * another address gets only a masked hint of that address, and an inbox id
 * that isn't the caller's is simply not found, so ids cannot be probed.
 *
 * An accepted invitation only ever reports `alreadyJoined`, while the caller
 * is still in that wedding. Otherwise it is not found: a used invitation
 * never lets a former member back in.
 */
export async function resolveInvitation(
  user: SessionUser,
  ref: InvitationRef,
): Promise<ResolvedInvitation> {
  if (!hasVerifiedMailbox(user)) {
    throw new ApiError(
      403,
      "EMAIL_NOT_VERIFIED",
      "Please verify your email before joining a wedding.",
    );
  }
  await connectToDatabase();

  let invite: OrganizerInviteRecord | null;
  if ("token" in ref) {
    invite = await OrganizerInvite.findOne({
      tokenHash: hashToken(ref.token),
    }).lean<OrganizerInviteRecord>();
  } else {
    if (!isValidObjectId(ref.inviteId)) throw notFound();
    invite = await OrganizerInvite.findById(
      ref.inviteId,
    ).lean<OrganizerInviteRecord>();
  }
  if (!invite) throw notFound();

  // The address is checked before anything else about the invitation.
  if (invite.emailNormalized !== user.emailNormalized) {
    if ("inviteId" in ref) throw notFound();
    throw new ApiError(
      403,
      "INVITATION_EMAIL_MISMATCH",
      "This invitation was sent to a different email address.",
      { details: { invitedEmailHint: maskEmail(invite.email) } },
    );
  }
  if (invite.invitedByUserId.equals(user._id)) throw notFound();

  if (invite.status === "revoked") {
    throw new ApiError(
      410,
      "INVITATION_REVOKED",
      "This invitation was withdrawn.",
    );
  }
  if (
    invite.status === "expired" ||
    (invite.status === "pending" && new Date() >= invite.expiresAt)
  ) {
    throw new ApiError(410, "INVITATION_EXPIRED", "This invitation expired.");
  }
  if (
    invite.status === "accepted" &&
    !invite.acceptedByUserId?.equals(user._id)
  ) {
    throw notFound();
  }

  const wedding = await Wedding.findOne({
    _id: invite.weddingId,
    status: "active",
  }).lean<WeddingRecord>();
  if (!wedding) throw notFound();

  const current = await getCurrentMembership(user._id);
  const inThisWedding = current?.wedding._id.equals(wedding._id) ?? false;
  if (invite.status === "accepted" && !inThisWedding) throw notFound();

  const inviter = await User.findById(invite.invitedByUserId)
    .select("fullName")
    .lean<{ fullName: string }>();

  return {
    invite,
    wedding,
    inviterName: inviter?.fullName ?? "",
    eligibility: inThisWedding
      ? "alreadyJoined"
      : current
        ? "mustDepart"
        : "canAccept",
    current,
  };
}
