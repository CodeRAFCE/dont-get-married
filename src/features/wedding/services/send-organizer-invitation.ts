import "server-only";
import type { Types } from "mongoose";
import { recordActivity } from "@/features/activity/services/record-activity";
import { normalizeEmail, User } from "@/features/auth/models/user";
import type { SessionUser } from "@/features/auth/services/session";
import { getAuthConfig } from "@/lib/auth/config";
import { generateToken, hashToken } from "@/lib/auth/tokens";
import { connectToDatabase } from "@/lib/database/connect";
import { isDuplicateKeyError } from "@/lib/database/duplicate-key";
import { sendEmail } from "@/lib/email/send-email";
import { ApiError, validationError } from "@/lib/http/responses";
import type { SendInvitationInput } from "../api-schemas";
import { INVITE_LIFETIME_DAYS } from "../constants";
import { organizerInviteMessage } from "../emails/organizer-invite-message";
import { OrganizerInvite } from "../models/organizer-invite";
import { WeddingMember } from "../models/wedding-member";
import { coupleLabel } from "../title";
import { ensureWeddingIndexes } from "./ensure-indexes";
import type { CurrentMembership } from "./membership";

const pending = () =>
  new ApiError(
    409,
    "INVITATION_PENDING",
    "This email already has a pending invitation.",
  );

/**
 * Invites an organizer by email (FR-ORG-002; the route allows admins only).
 * The invitation lasts seven days and is saved before the email goes out, so
 * a failed send is reported as `emailDelivery: "failed"` without losing it.
 * Inviting an address again resends only when its last email failed; the
 * link is replaced, so the old one stops working. Otherwise a pending
 * invitation is a conflict.
 */
export async function sendOrganizerInvitation(
  user: SessionUser,
  current: CurrentMembership,
  input: SendInvitationInput,
) {
  const emailNormalized = normalizeEmail(input.email);
  if (emailNormalized === user.emailNormalized) {
    throw validationError({ email: "That’s your own email." });
  }

  const mongoose = await connectToDatabase();
  await ensureWeddingIndexes();
  const { wedding, membership } = current;

  const invitee = await User.findOne({ emailNormalized })
    .select("_id")
    .lean<{ _id: Types.ObjectId }>();
  if (
    invitee &&
    (await WeddingMember.exists({
      userId: invitee._id,
      weddingId: wedding._id,
    }))
  ) {
    throw new ApiError(
      409,
      "ALREADY_ORGANIZER",
      "This person is already an organizer of your wedding.",
    );
  }

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + INVITE_LIFETIME_DAYS * 24 * 60 * 60 * 1000,
  );
  const token = generateToken();
  const tokenHash = hashToken(token);
  const deliveryClaimUntil = new Date(now.getTime() + 60_000);
  const actor = {
    id: user._id,
    name: user.fullName,
    role: membership.role,
  };

  // An expired invitation must not block a fresh one for the same address.
  await OrganizerInvite.updateMany(
    {
      weddingId: wedding._id,
      emailNormalized,
      status: "pending",
      expiresAt: { $lte: now },
    },
    { $set: { status: "expired" } },
  );

  const existing = await OrganizerInvite.findOne({
    weddingId: wedding._id,
    emailNormalized,
    status: "pending",
  })
    .select("_id")
    .lean<{ _id: Types.ObjectId }>();

  let inviteId: Types.ObjectId;
  let created = true;
  try {
    if (existing) {
      created = false;
      const rotated = await mongoose.connection.transaction(async (session) => {
        const updated = await OrganizerInvite.findOneAndUpdate(
          {
            _id: existing._id,
            status: "pending",
            $or: [
              { emailDelivery: "failed" },
              { emailDelivery: "sending", deliveryClaimUntil: { $lte: now } },
            ],
          },
          {
            $set: {
              tokenHash,
              deliveryClaimUntil,
              emailDelivery: "sending",
              expiresAt,
              role: input.role,
              email: input.email,
            },
          },
          { session, returnDocument: "after", lean: true },
        );
        if (!updated) throw pending();
        await recordActivity(
          {
            weddingId: wedding._id,
            actor,
            module: "organizers",
            action: "invitationResent",
            entityType: "organizerInvite",
            entityId: updated._id,
            description: `Resent the ${input.role} invitation to ${input.email}`,
          },
          session,
        );
        return updated;
      });
      inviteId = rotated._id;
    } else {
      inviteId = await mongoose.connection.transaction(async (session) => {
        const [invite] = await OrganizerInvite.create(
          [
            {
              weddingId: wedding._id,
              invitedByUserId: user._id,
              email: input.email,
              emailNormalized,
              role: input.role,
              tokenHash,
              deliveryClaimUntil,
              emailDelivery: "sending",
              expiresAt,
            },
          ],
          { session },
        );
        await recordActivity(
          {
            weddingId: wedding._id,
            actor,
            module: "organizers",
            action: "invited",
            entityType: "organizerInvite",
            entityId: invite._id,
            description: `Invited ${input.email} as ${input.role}`,
          },
          session,
        );
        return invite._id;
      });
    }
  } catch (error) {
    if (isDuplicateKeyError(error)) throw pending();
    throw error;
  }

  const result = await sendEmail(
    organizerInviteMessage({
      to: input.email,
      inviterName: user.fullName,
      coupleLabel: coupleLabel(wedding),
      role: input.role,
      appBaseUrl: getAuthConfig().appBaseUrl,
      token,
    }),
  );
  const emailDelivery = result.ok ? ("sent" as const) : ("failed" as const);
  const delivery = await OrganizerInvite.updateOne(
    { _id: inviteId, tokenHash, emailDelivery: "sending" },
    { $set: { emailDelivery }, $unset: { deliveryClaimUntil: 1 } },
  );
  if (!delivery.matchedCount) throw pending();

  return {
    created,
    invitation: {
      id: inviteId.toString(),
      email: input.email,
      role: input.role,
      status: "pending" as const,
      expiresAt: expiresAt.toISOString(),
      emailDelivery,
    },
  };
}
