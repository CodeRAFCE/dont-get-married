import "server-only";
import mongoose, {
  Schema,
  type HydratedDocument,
  type InferSchemaType,
  type Model,
} from "mongoose";

/** Registered organizer accounts (docs/DATABASE-DESIGN.md §3.1). */
const userSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    emailNormalized: { type: String, required: true },
    emailVerifiedAt: { type: Date },
    // Legacy registrations could set emailVerifiedAt without mailbox proof.
    mailboxConfirmed: { type: Boolean },
    passwordHash: { type: String },
    googleSubject: { type: String },
    status: {
      type: String,
      enum: ["active", "disabled"],
      required: true,
      default: "active",
    },
    authVersion: { type: Number, required: true, default: 0 },
  },
  { collection: "users", timestamps: true, versionKey: false },
);

userSchema.index({ emailNormalized: 1 }, { unique: true });
userSchema.index(
  { googleSubject: 1 },
  {
    unique: true,
    partialFilterExpression: { googleSubject: { $type: "string" } },
  },
);

export type UserFields = InferSchemaType<typeof userSchema>;
export type UserDocument = HydratedDocument<UserFields>;

export const User: Model<UserFields> =
  (mongoose.models.User as Model<UserFields> | undefined) ??
  mongoose.model<UserFields>("User", userSchema);

/** Trim and lowercase only; no provider-specific alias stripping. */
export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function hasVerifiedMailbox(
  user: Pick<UserFields, "emailVerifiedAt" | "mailboxConfirmed">,
) {
  return Boolean(user.emailVerifiedAt && user.mailboxConfirmed);
}
