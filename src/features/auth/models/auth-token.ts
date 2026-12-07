import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

export const AUTH_TOKEN_PURPOSES = ["verifyEmail", "resetPassword"] as const;
export type AuthTokenPurpose = (typeof AUTH_TOKEN_PURPOSES)[number];

/**
 * Single-use email links for verification and password reset
 * (docs/DATABASE-DESIGN.md §3.3). Only the token digest is stored.
 */
const authTokenSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    purpose: { type: String, enum: AUTH_TOKEN_PURPOSES, required: true },
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    consumedAt: { type: Date },
    // Binds the link to the address it was sent to.
    emailNormalized: { type: String, required: true },
  },
  { collection: "authTokens", timestamps: true, versionKey: false },
);

authTokenSchema.index({ tokenHash: 1 }, { unique: true });
authTokenSchema.index({ userId: 1, purpose: 1 });
// Cleanup only: expiry is always checked when a token is used.
authTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type AuthTokenFields = InferSchemaType<typeof authTokenSchema>;

export const AuthToken: Model<AuthTokenFields> =
  (mongoose.models.AuthToken as Model<AuthTokenFields> | undefined) ??
  mongoose.model<AuthTokenFields>("AuthToken", authTokenSchema);
