import "server-only";
import { isValidObjectId, Types } from "mongoose";
import { User } from "@/features/auth/models/user";
import type { SessionUser } from "@/features/auth/services/session";
import { hasVerifiedMailbox } from "@/features/auth/models/user";
import { connectToDatabase } from "@/lib/database/connect";
import { ApiError } from "@/lib/http/responses";
import { OrganizerInvite } from "../models/organizer-invite";
import { Wedding } from "../models/wedding";
import { WeddingMember } from "../models/wedding-member";
import { toInvitationDto } from "./invitation-dto";

type InviteRow = {
  _id: Types.ObjectId;
  weddingId: Types.ObjectId;
  invitedByUserId: Types.ObjectId;
  role: "admin" | "manager";
  expiresAt: Date;
  createdAt: Date;
};

function encodeCursor(row: InviteRow) {
  const raw = `${row.createdAt.getTime()}.${row._id.toString()}`;
  return Buffer.from(raw).toString("base64url");
}

function decodeCursor(cursor: string) {
  const [time, id] = Buffer.from(cursor, "base64url").toString().split(".");
  const createdAt = new Date(Number(time));
  if (!id || Number.isNaN(createdAt.getTime()) || !isValidObjectId(id)) {
    throw new ApiError(400, "INVALID_CURSOR", "The page cursor is not valid.");
  }
  return { createdAt, id: new Types.ObjectId(id) };
}

/**
 * Pending, unexpired organizer invitations for the caller's verified email,
 * newest first. Invitations to archived weddings and to the caller's own
 * wedding are left out. Each item carries the couple's label, the wedding
 * date and place, the role, who invited them and when.
 */
export async function listMyInvitations(
  user: SessionUser,
  query: { limit: number; cursor?: string },
) {
  if (!hasVerifiedMailbox(user)) {
    return { items: [], limit: query.limit, nextCursor: null, hasMore: false };
  }
  await connectToDatabase();

  const after = query.cursor ? decodeCursor(query.cursor) : null;
  const own = await WeddingMember.findOne({ userId: user._id })
    .select("weddingId")
    .lean<{ weddingId: Types.ObjectId }>();
  const rows = await OrganizerInvite.aggregate<
    InviteRow & {
      wedding: {
        partnerOneName: string;
        partnerTwoName: string;
        weddingDate: string;
        location?: string;
      };
    }
  >([
    {
      $match: {
        emailNormalized: user.emailNormalized,
        status: "pending",
        expiresAt: { $gt: new Date() },
        ...(own ? { weddingId: { $ne: own.weddingId } } : {}),
        ...(after
          ? {
              $or: [
                { createdAt: { $lt: after.createdAt } },
                { createdAt: after.createdAt, _id: { $lt: after.id } },
              ],
            }
          : {}),
      },
    },
    { $sort: { createdAt: -1, _id: -1 } },
    {
      $lookup: {
        from: Wedding.collection.name,
        localField: "weddingId",
        foreignField: "_id",
        pipeline: [
          { $match: { status: "active" } },
          {
            $project: {
              partnerOneName: 1,
              partnerTwoName: 1,
              weddingDate: 1,
              location: 1,
            },
          },
        ],
        as: "wedding",
      },
    },
    { $unwind: "$wedding" },
    { $limit: query.limit + 1 },
    {
      $project: {
        wedding: 1,
        invitedByUserId: 1,
        role: 1,
        expiresAt: 1,
        createdAt: 1,
      },
    },
  ]);
  const hasMore = rows.length > query.limit;
  const page = rows.slice(0, query.limit);
  const inviters = await User.find({
    _id: { $in: page.map((row) => row.invitedByUserId) },
  })
    .select("fullName")
    .lean<{ _id: Types.ObjectId; fullName: string }[]>();

  const inviterById = new Map(
    inviters.map((item) => [item._id.toString(), item]),
  );

  const items = page.map((row) =>
    toInvitationDto(
      row,
      row.wedding,
      inviterById.get(row.invitedByUserId.toString())?.fullName ?? "",
    ),
  );

  return {
    items,
    limit: query.limit,
    nextCursor: hasMore ? encodeCursor(page[page.length - 1]) : null,
    hasMore,
  };
}
