import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * One record per signed-in device (docs/DATABASE-DESIGN.md §3.2). Lets logout
 * and password reset revoke a JWT before it expires.
 */
const authLoginSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    jtiHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date },
  },
  { collection: "authLogins", timestamps: true, versionKey: false },
);

authLoginSchema.index({ jtiHash: 1 }, { unique: true });
authLoginSchema.index({ userId: 1 });
authLoginSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type AuthLoginFields = InferSchemaType<typeof authLoginSchema>;

export const AuthLogin: Model<AuthLoginFields> =
  (mongoose.models.AuthLogin as Model<AuthLoginFields> | undefined) ??
  mongoose.model<AuthLoginFields>("AuthLogin", authLoginSchema);
