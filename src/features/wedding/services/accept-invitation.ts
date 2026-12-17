import "server-only";
import { recordActivity } from "@/features/activity/services/record-activity";
import type { SessionUser } from "@/features/auth/services/session";
import { connectToDatabase } from "@/lib/database/connect";
import { isDuplicateKeyError } from "@/lib/database/duplicate-key";
import { ApiError } from "@/lib/http/responses";
import { ROUTES } from "@/lib/routes";
import type { OrganizerRole } from "../constants";
import { OrganizerInvite } from "../models/organizer-invite";
import { Wedding } from "../models/wedding";
import { WeddingMember } from "../models/wedding-member";
import { ensureWeddingIndexes } from "./ensure-indexes";
import type { CurrentMembership } from "./membership";
import { resolveInvitation, type InvitationRef } from "./resolve-invitation";

const alreadyMember = () =>
  new ApiError(
    409,
    "ALREADY_WEDDING_MEMBER",
    "You already belong to a wedding. Open your dashboard to continue.",
  );

/** Thrown inside the transaction when the invitation changed after the check. */
class InvitationChanged extends Error {}

function joined(weddingId: string, role: OrganizerRole) {
  return { membership: { weddingId, role }, nextPath: ROUTES.dashboard };
}

function joinedCurrent(current: CurrentMembership) {
  return joined(current.wedding._id.toString(), current.membership.role);
}

/**
 * The outcome once a write lost a race: the invitation was revoked or expired
 * meanwhile (that error is thrown), the caller joined this wedding in another
 * request (success), or joined a different one (409).
 */
async function settle(user: SessionUser, ref: InvitationRef, error: unknown) {
  const again = await resolveInvitation(user, ref);
  if (again.eligibility === "alreadyJoined" && again.current) {
    return joinedCurrent(again.current);
  }
  if (again.eligibility === "mustDepart") throw alreadyMember();
  // Still acceptable on a re-check: only a clock edge gets here.
  if (error instanceof InvitationChanged) {
    throw new ApiError(
      409,
      "INVITATION_CHANGED",
      "This invitation just changed. Please try again.",
    );
  }
  throw error;
}

/**
 * Joins the invited wedding (FR-ORG-003). The checks are repeated at write
 * time: the invitation is accepted only while it is still pending, unexpired
 * and addressed to the caller, in the same transaction as the membership,
 * the membership and removal-impact revisions and the activity record. The unique index on the
 * member's user keeps an account in one wedding. Accepting a wedding the
 * caller already belongs to succeeds without changing anything, and another
 * wedding's membership is a 409: joining never leaves a wedding.
 */
export async function acceptInvitation(user: SessionUser, ref: InvitationRef) {
  const resolved = await resolveInvitation(user, ref);
  if (resolved.eligibility === "alreadyJoined" && resolved.current) {
    return joinedCurrent(resolved.current);
  }
  if (resolved.eligibility !== "canAccept") throw alreadyMember();

  const { invite, wedding } = resolved;
  const mongoose = await connectToDatabase();
  await ensureWeddingIndexes();
  const now = new Date();

  try {
    await mongoose.connection.transaction(async (session) => {
      const accepted = await OrganizerInvite.updateOne(
        {
          _id: invite._id,
          status: "pending",
          emailNormalized: user.emailNormalized,
          expiresAt: { $gt: now },
        },
        {
          $set: {
            status: "accepted",
            acceptedByUserId: user._id,
            acceptedAt: now,
          },
        },
        { session },
      );
      if (!accepted.modifiedCount) throw new InvitationChanged();

      const guarded = await Wedding.updateOne(
        { _id: wedding._id, status: "active" },
        { $inc: { membershipRevision: 1, removalImpactRevision: 1 } },
        { session },
      );
      if (!guarded.modifiedCount) throw new InvitationChanged();

      await WeddingMember.create(
        [
          {
            userId: user._id,
            weddingId: wedding._id,
            role: invite.role,
            joinedAt: now,
            invitedByUserId: invite.invitedByUserId,
          },
        ],
        { session },
      );
      await recordActivity(
        {
          weddingId: wedding._id,
          actor: { id: user._id, name: user.fullName, role: invite.role },
          module: "organizers",
          action: "joined",
          entityType: "organizerInvite",
          entityId: invite._id,
          description: `Joined as ${invite.role}`,
        },
        session,
      );
    });
  } catch (error) {
    if (error instanceof InvitationChanged || isDuplicateKeyError(error)) {
      return settle(user, ref, error);
    }
    throw error;
  }

  return joined(wedding._id.toString(), invite.role);
}
