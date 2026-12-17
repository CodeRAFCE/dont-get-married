import "server-only";
import mongoose, {
  Schema,
  type InferSchemaType,
  type Model,
  type Types,
} from "mongoose";
import { WEDDING_STATUSES } from "../constants";

/** One wedding and its details (docs/DATABASE-DESIGN.md §3.4). */
const weddingSchema = new Schema(
  {
    partnerOneName: { type: String, required: true, trim: true },
    partnerTwoName: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    /** Primary date, `YYYY-MM-DD`. */
    weddingDate: { type: String, required: true },
    /** IANA zone the countdown is counted in. */
    timezone: { type: String, required: true },
    location: { type: String, trim: true },
    description: { type: String, trim: true },
    status: {
      type: String,
      enum: WEDDING_STATUSES,
      required: true,
      default: "active",
    },
    /** Set when an admin removes the wedding. */
    archivedAt: { type: Date },
    // History only: the creator has no extra authority.
    createdByUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    membershipRevision: { type: Number, required: true, default: 0 },
    removalImpactRevision: { type: Number, required: true, default: 0 },
  },
  { collection: "weddings", timestamps: true, versionKey: false },
);

export type WeddingFields = InferSchemaType<typeof weddingSchema>;

/** A wedding as read back from MongoDB with `.lean()`. */
export type WeddingRecord = WeddingFields & {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const Wedding: Model<WeddingFields> =
  (mongoose.models.Wedding as Model<WeddingFields> | undefined) ??
  mongoose.model<WeddingFields>("Wedding", weddingSchema);
