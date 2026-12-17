import "server-only";
import { recordActivity } from "@/features/activity/services/record-activity";
import type { SessionUser } from "@/features/auth/services/session";
import { connectToDatabase } from "@/lib/database/connect";
import { ApiError } from "@/lib/http/responses";
import type { ArchiveWeddingInput } from "../api-schemas";
import { Wedding } from "../models/wedding";
import { WeddingMember } from "../models/wedding-member";
import { noWedding, type CurrentMembership } from "./membership";
import { decodeRevision } from "./removal-impact";

const staleReview = () =>
  new ApiError(
    409,
    "REMOVAL_REVIEW_STALE",
    "Something changed since you reviewed this. Review what will be removed and confirm again.",
  );

/**
 * Removes the caller's wedding (FR-WED-005, D-07a): any admin, after
 * reviewing the removal impact, with no second approval. Removal is logical:
 * the wedding is archived, every membership is released and nothing else is
 * deleted. It succeeds only if nothing in the reviewed set changed since the
 * review and the caller is still an admin, checked inside the transaction.
 */
export async function archiveWedding(
  user: SessionUser,
  current: CurrentMembership,
  input: ArchiveWeddingInput,
) {
  const reviewed = decodeRevision(input.revision);
  if (!reviewed || !current.membership._id.equals(reviewed.membershipId)) {
    throw staleReview();
  }

  const weddingId = current.wedding._id;
  const mongoose = await connectToDatabase();

  await mongoose.connection.transaction(async (session) => {
    const archived = await Wedding.updateOne(
      {
        _id: weddingId,
        status: "active",
        removalImpactRevision: reviewed.removalImpactRevision,
      },
      {
        $set: { status: "archived", archivedAt: new Date() },
        $inc: { membershipRevision: 1, removalImpactRevision: 1 },
      },
      { session },
    );
    if (!archived.modifiedCount) {
      const stillActive = await Wedding.exists({
        _id: weddingId,
        status: "active",
      }).session(session);
      throw stillActive ? staleReview() : noWedding();
    }

    const stillAdmin = await WeddingMember.exists({
      _id: reviewed.membershipId,
      userId: user._id,
      weddingId,
      role: "admin",
    }).session(session);
    if (!stillAdmin) {
      throw new ApiError(403, "FORBIDDEN", "Only a wedding admin can do this.");
    }

    await WeddingMember.deleteMany({ weddingId }, { session });
    await recordActivity(
      {
        weddingId,
        actor: { id: user._id, name: user.fullName, role: "admin" },
        module: "wedding",
        action: "archived",
        entityType: "wedding",
        entityId: weddingId,
        description: `Removed the wedding: ${current.wedding.title}`,
      },
      session,
    );
  });
}
