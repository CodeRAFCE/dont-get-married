import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * Read-only history of meaningful changes (docs/DATABASE-DESIGN.md §3.12).
 * Written with the change itself; the screen that lists it ships in V0.2.
 */
const activityLogSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    actorType: {
      type: String,
      enum: ["organizer", "guest", "system"],
      required: true,
    },
    actorId: { type: Schema.Types.ObjectId },
    /** Snapshots at the time of the action, not a source of permissions. */
    actorName: { type: String },
    actorRole: { type: String },
    module: { type: String, required: true },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: Schema.Types.ObjectId, required: true },
    /** Safe summary: no tokens, passwords or personal data dumps. */
    description: { type: String, required: true },
  },
  {
    collection: "activityLogs",
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

activityLogSchema.index({ weddingId: 1, createdAt: -1, _id: -1 });
activityLogSchema.index({ weddingId: 1, module: 1, createdAt: -1 });

export type ActivityLogFields = InferSchemaType<typeof activityLogSchema>;

export const ActivityLog: Model<ActivityLogFields> =
  (mongoose.models.ActivityLog as Model<ActivityLogFields> | undefined) ??
  mongoose.model<ActivityLogFields>("ActivityLog", activityLogSchema);
