import "server-only";
import { recordActivity } from "@/features/activity/services/record-activity";
import type { SessionUser } from "@/features/auth/services/session";
import { hasVerifiedMailbox } from "@/features/auth/models/user";
import { connectToDatabase } from "@/lib/database/connect";
import { isDuplicateKeyError } from "@/lib/database/duplicate-key";
import { ApiError } from "@/lib/http/responses";
import { ROUTES } from "@/lib/routes";
import type { CreateWeddingInput } from "../api-schemas";
import { DEFAULT_TIMEZONE } from "../constants";
import { Wedding, type WeddingRecord } from "../models/wedding";
import { WeddingMember } from "../models/wedding-member";
import { defaultWeddingTitle } from "../title";
import { ensureWeddingIndexes } from "./ensure-indexes";
import { toWeddingDto } from "./wedding-dto";
import { assertWeddingDateInRange } from "./wedding-date";

const alreadyMember = () =>
  new ApiError(
    409,
    "ALREADY_WEDDING_MEMBER",
    "You already belong to a wedding. Open your dashboard to continue.",
  );

/**
 * Creates a wedding and makes the caller its first admin (FR-WED-001). The
 * wedding, the membership and the activity record commit together. The unique
 * index on the membership's user decides races, so repeated or concurrent
 * requests produce at most one wedding per account.
 */
export async function createWedding(
  user: SessionUser,
  input: CreateWeddingInput,
) {
  if (!hasVerifiedMailbox(user)) {
    throw new ApiError(
      403,
      "EMAIL_NOT_VERIFIED",
      "Please verify your email before creating a wedding.",
    );
  }
  const timezone = input.timezone ?? DEFAULT_TIMEZONE;
  assertWeddingDateInRange(input.weddingDate, timezone);

  const mongoose = await connectToDatabase();
  await ensureWeddingIndexes();
  if (await WeddingMember.exists({ userId: user._id })) throw alreadyMember();

  const now = new Date();
  try {
    const created = await mongoose.connection.transaction(async (session) => {
      const [wedding] = await Wedding.create(
        [
          {
            partnerOneName: input.partnerOneName,
            partnerTwoName: input.partnerTwoName,
            title:
              input.title ||
              defaultWeddingTitle(input.partnerOneName, input.partnerTwoName),
            weddingDate: input.weddingDate,
            timezone,
            ...(input.location ? { location: input.location } : {}),
            ...(input.description ? { description: input.description } : {}),
            createdByUserId: user._id,
          },
        ],
        { session },
      );
      await WeddingMember.create(
        [
          {
            userId: user._id,
            weddingId: wedding._id,
            role: "admin",
            joinedAt: now,
          },
        ],
        { session },
      );
      await recordActivity(
        {
          weddingId: wedding._id,
          actor: { id: user._id, name: user.fullName, role: "admin" },
          module: "wedding",
          action: "created",
          entityType: "wedding",
          entityId: wedding._id,
          description: `Created the wedding: ${wedding.title}`,
        },
        session,
      );
      return wedding.toObject() as WeddingRecord;
    });

    return {
      ...toWeddingDto(created),
      membership: { weddingId: created._id.toString(), role: "admin" as const },
      nextPath: ROUTES.dashboard,
    };
  } catch (error) {
    if (isDuplicateKeyError(error)) throw alreadyMember();
    throw error;
  }
}
