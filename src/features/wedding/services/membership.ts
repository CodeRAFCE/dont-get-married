import "server-only";
import type { NextRequest } from "next/server";
import type { Types } from "mongoose";
import { requireSession, type Session } from "@/features/auth/services/session";
import { connectToDatabase } from "@/lib/database/connect";
import { ApiError } from "@/lib/http/responses";
import { Wedding, type WeddingRecord } from "../models/wedding";
import {
  WeddingMember,
  type WeddingMemberRecord,
} from "../models/wedding-member";

/** The caller has no current membership, or its wedding was removed. */
export const noWedding = () =>
  new ApiError(404, "NO_WEDDING", "You don't have a wedding yet.");

export type CurrentMembership = {
  membership: WeddingMemberRecord;
  wedding: WeddingRecord;
};

/**
 * The user's wedding and role, read fresh on every call so a removed member
 * loses access on the next request (FR-ORG-005). A membership whose wedding is
 * archived counts as none.
 */
export async function getCurrentMembership(
  userId: Types.ObjectId | string,
): Promise<CurrentMembership | null> {
  await connectToDatabase();
  const membership = await WeddingMember.findOne({
    userId,
  }).lean<WeddingMemberRecord>();
  if (!membership) return null;
  const wedding = await Wedding.findOne({
    _id: membership.weddingId,
    status: "active",
  }).lean<WeddingRecord>();
  return wedding ? { membership, wedding } : null;
}

/**
 * For wedding-scoped route handlers: the signed-in organizer with their
 * wedding, resolved from the membership and never from the request. Throws
 * `404 NO_WEDDING` without one and `403 FORBIDDEN` when `role: "admin"` is
 * required and the caller is a manager.
 */
export async function requireOrganizer(
  request: NextRequest,
  options: { role?: "admin" } = {},
): Promise<CurrentMembership & { session: Session }> {
  const session = await requireSession(request);
  const current = await getCurrentMembership(session.user._id);
  if (!current) throw noWedding();
  if (options.role === "admin" && current.membership.role !== "admin") {
    throw new ApiError(403, "FORBIDDEN", "Only a wedding admin can do this.");
  }
  return { ...current, session };
}
