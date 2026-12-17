import "server-only";
import type { Types } from "mongoose";
import { connectToDatabase } from "@/lib/database/connect";
import { Wedding, type WeddingRecord } from "../models/wedding";
import { WeddingMember } from "../models/wedding-member";
import { noWedding, type CurrentMembership } from "./membership";

export type ReviewedRevision = {
  membershipId: string;
  removalImpactRevision: number;
};

/**
 * The opaque `revision` an admin reviews before removing the wedding. It binds
 * the review to the admin's membership (a membership row never moves between
 * weddings) and to `weddings.removalImpactRevision`, which every change to the
 * reviewed records bumps. It only detects a stale review: an admin who could
 * forge one may remove the wedding anyway, so it is not signed.
 */
export function encodeRevision(revision: ReviewedRevision) {
  return Buffer.from(
    `${revision.membershipId}.${revision.removalImpactRevision}`,
  ).toString("base64url");
}

/** The reviewed revision, or `null` when the value isn't one of ours. */
export function decodeRevision(value: string): ReviewedRevision | null {
  const match = /^([a-f0-9]{24})\.(\d{1,15})$/.exec(
    Buffer.from(value, "base64url").toString("utf8"),
  );
  if (!match) return null;
  return {
    membershipId: match[1],
    removalImpactRevision: Number(match[2]),
  };
}

/**
 * What removing the caller's wedding affects (FR-WED-005), for an admin's
 * review. The counts and the revision come from one snapshot, so they always
 * describe the same state. Read-only.
 */
export async function getRemovalImpact(current: CurrentMembership) {
  const weddingId: Types.ObjectId = current.wedding._id;
  const mongoose = await connectToDatabase();

  return mongoose.connection.transaction(
    async (session) => {
      const wedding = await Wedding.findOne(
        { _id: weddingId, status: "active" },
        { removalImpactRevision: 1 },
        { session },
      ).lean<Pick<WeddingRecord, "_id" | "removalImpactRevision">>();
      if (!wedding) throw noWedding();

      const memberCount = await WeddingMember.countDocuments(
        { weddingId },
        { session },
      );
      return {
        memberCount,
        // Counted here, in the same snapshot, once EVT adds events.
        eventCount: 0,
        revision: encodeRevision({
          membershipId: current.membership._id.toString(),
          removalImpactRevision: wedding.removalImpactRevision,
        }),
      };
    },
    { readConcern: { level: "snapshot" } },
  );
}
