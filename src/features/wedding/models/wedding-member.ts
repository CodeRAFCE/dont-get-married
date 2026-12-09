import "server-only";
import mongoose, {
  Schema,
  type InferSchemaType,
  type Model,
  type Types,
} from "mongoose";
import { ORGANIZER_ROLES } from "../constants";

/**
 * Current organizers and their roles (docs/DATABASE-DESIGN.md §3.5). A user
 * has at most one row, which is what limits an account to one wedding.
 */
const weddingMemberSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    role: { type: String, enum: ORGANIZER_ROLES, required: true },
    joinedAt: { type: Date, required: true },
    invitedByUserId: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { collection: "weddingMembers", timestamps: true, versionKey: false },
);

weddingMemberSchema.index({ userId: 1 }, { unique: true });
weddingMemberSchema.index({ weddingId: 1, role: 1 });

export type WeddingMemberFields = InferSchemaType<typeof weddingMemberSchema>;

/** A membership as read back from MongoDB with `.lean()`. */
export type WeddingMemberRecord = WeddingMemberFields & { _id: Types.ObjectId };

export const WeddingMember: Model<WeddingMemberFields> =
  (mongoose.models.WeddingMember as Model<WeddingMemberFields> | undefined) ??
  mongoose.model<WeddingMemberFields>("WeddingMember", weddingMemberSchema);
