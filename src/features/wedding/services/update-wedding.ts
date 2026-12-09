import "server-only";
import { recordActivity } from "@/features/activity/services/record-activity";
import type { SessionUser } from "@/features/auth/services/session";
import { connectToDatabase } from "@/lib/database/connect";
import { ApiError } from "@/lib/http/responses";
import type { UpdateWeddingInput } from "../api-schemas";
import { Wedding, type WeddingRecord } from "../models/wedding";
import { defaultWeddingTitle } from "../title";
import type { CurrentMembership } from "./membership";
import { toWeddingDto } from "./wedding-dto";
import { assertWeddingDateInRange } from "./wedding-date";

const REQUIRED_FIELDS = [
  "partnerOneName",
  "partnerTwoName",
  "weddingDate",
  "timezone",
] as const;

/**
 * Updates the caller's wedding (FR-WED-004; the route allows admins only).
 * Only supplied fields change and `null` clears the location or description.
 * An empty title falls back to the couple's names. Saving the same values
 * again changes nothing and records nothing.
 */
export async function updateWedding(
  user: SessionUser,
  current: CurrentMembership,
  input: UpdateWeddingInput,
) {
  const { wedding } = current;
  const set: Record<string, string> = {};
  const unset: Record<string, 1> = {};

  for (const field of REQUIRED_FIELDS) {
    const value = input[field];
    if (value !== undefined && value !== wedding[field]) set[field] = value;
  }
  if (input.title !== undefined) {
    const title =
      input.title ||
      defaultWeddingTitle(
        input.partnerOneName ?? wedding.partnerOneName,
        input.partnerTwoName ?? wedding.partnerTwoName,
      );
    if (title !== wedding.title) set.title = title;
  }
  for (const field of ["location", "description"] as const) {
    const value = input[field];
    if (value === undefined) continue;
    if (value === null || value === "") {
      if (wedding[field] !== undefined) unset[field] = 1;
    } else if (value !== wedding[field]) {
      set[field] = value;
    }
  }

  const dateChanged = set.weddingDate !== undefined;
  if (dateChanged) {
    assertWeddingDateInRange(set.weddingDate, set.timezone ?? wedding.timezone);
  }

  if (Object.keys(set).length === 0 && Object.keys(unset).length === 0) {
    return toWeddingDto(wedding);
  }

  const mongoose = await connectToDatabase();
  const updated = await mongoose.connection.transaction(async (session) => {
    const saved = await Wedding.findOneAndUpdate(
      { _id: wedding._id, status: "active" },
      {
        ...(Object.keys(set).length > 0 ? { $set: set } : {}),
        ...(Object.keys(unset).length > 0 ? { $unset: unset } : {}),
      },
      { session, returnDocument: "after", lean: true },
    );
    if (!saved) {
      throw new ApiError(404, "NO_WEDDING", "You don't have a wedding yet.");
    }
    await recordActivity(
      {
        weddingId: wedding._id,
        actor: {
          id: user._id,
          name: user.fullName,
          role: current.membership.role,
        },
        module: "wedding",
        action: "updated",
        entityType: "wedding",
        entityId: wedding._id,
        description: "Updated the wedding details",
      },
      session,
    );
    return saved as WeddingRecord;
  });
  return toWeddingDto(updated);
}
