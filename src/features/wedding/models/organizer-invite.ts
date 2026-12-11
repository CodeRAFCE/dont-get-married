import "server-only";
import mongoose, {
  Schema,
  type InferSchemaType,
  type Model,
  type Types,
} from "mongoose";
import { INVITE_STATUSES, ORGANIZER_ROLES } from "../constants";

/**
 * Organizer invitations (docs/DATABASE-DESIGN.md §3.6). Only the digest of the
 * emailed token is stored, and `expiresAt` is checked on every use.
 */
const organizerInviteSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    invitedByUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    /** As the admin typed it, for display. */
    email: { type: String, required: true, trim: true },
    emailNormalized: { type: String, required: true },
    role: { type: String, enum: ORGANIZER_ROLES, required: true },
    tokenHash: { type: String, required: true },
    status: {
      type: String,
      enum: INVITE_STATUSES,
      required: true,
      default: "pending",
    },
    expiresAt: { type: Date, required: true },
    // A timed claim allows recovery if the sender stops mid-attempt.
    deliveryClaimUntil: { type: Date },
    emailDelivery: {
      type: String,
      enum: ["sending", "sent", "failed"],
      required: true,
      default: "sending",
    },
    acceptedByUserId: { type: Schema.Types.ObjectId, ref: "User" },
    acceptedAt: { type: Date },
  },
  { collection: "organizerInvites", timestamps: true, versionKey: false },
);

organizerInviteSchema.index({ tokenHash: 1 }, { unique: true });
organizerInviteSchema.index(
  { weddingId: 1, emailNormalized: 1 },
  { unique: true, partialFilterExpression: { status: "pending" } },
);
organizerInviteSchema.index({ emailNormalized: 1, status: 1, expiresAt: 1 });
organizerInviteSchema.index({ weddingId: 1, createdAt: -1 });

export type OrganizerInviteFields = InferSchemaType<
  typeof organizerInviteSchema
>;

/** An invitation as read back from MongoDB with `.lean()`. */
export type OrganizerInviteRecord = OrganizerInviteFields & {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const OrganizerInvite: Model<OrganizerInviteFields> =
  (mongoose.models.OrganizerInvite as
    Model<OrganizerInviteFields> | undefined) ??
  mongoose.model<OrganizerInviteFields>(
    "OrganizerInvite",
    organizerInviteSchema,
  );
