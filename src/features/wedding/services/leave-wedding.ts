import "server-only";
import { recordActivity } from "@/features/activity/services/record-activity";
import type { SessionUser } from "@/features/auth/services/session";
import { connectToDatabase } from "@/lib/database/connect";
import { ApiError } from "@/lib/http/responses";
import type { LeaveWeddingInput } from "../api-schemas";
import { Wedding } from "../models/wedding";
import {
  WeddingMember,
  type WeddingMemberRecord,
} from "../models/wedding-member";
import { noWedding, type CurrentMembership } from "./membership";

/**
 * Removes the caller's own membership (FR-ORG-004, PRD-V0.1 membership
 * table). A manager may always leave; an admin only while another admin
 * remains, so a wedding never has zero admins. The wedding, its records and
 * its history stay.
 *
 * The transaction bumps the wedding's revisions first, so leaves, accepts and
 * removals of one wedding run one after another (the driver retries the
 * loser), and only then rechecks the reviewed membership and counts the other
 * admins.
 */
export async function leaveWedding(
  user: SessionUser,
  current: CurrentMembership,
  input: LeaveWeddingInput,
) {
  const weddingId = current.wedding._id;
  const mongoose = await connectToDatabase();

  await mongoose.connection.transaction(async (session) => {
    const guarded = await Wedding.updateOne(
      { _id: weddingId, status: "active" },
      { $inc: { membershipRevision: 1, removalImpactRevision: 1 } },
      { session },
    );
    if (!guarded.modifiedCount) throw noWedding();

    const membership = await WeddingMember.findOne(
      { _id: input.membershipId, userId: user._id, weddingId },
      null,
      { session },
    ).lean<WeddingMemberRecord>();
    if (!membership) {
      throw new ApiError(
        409,
        "MEMBERSHIP_CHANGED",
        "Your membership changed. Reload the page and try again.",
      );
    }

    if (membership.role === "admin") {
      const otherAdmins = await WeddingMember.countDocuments(
        { weddingId, role: "admin", _id: { $ne: membership._id } },
        { session },
      );
      if (otherAdmins === 0) {
        throw new ApiError(
          409,
          "LAST_ADMIN",
          "You're the only admin. Another organizer must become an admin before you can leave, or you can remove the wedding.",
        );
      }
    }

    await WeddingMember.deleteOne({ _id: membership._id }, { session });
    await recordActivity(
      {
        weddingId,
        actor: { id: user._id, name: user.fullName, role: membership.role },
        module: "organizers",
        action: "left",
        entityType: "weddingMember",
        entityId: membership._id,
        description: `Left the wedding as ${membership.role}`,
      },
      session,
    );
  });
}
