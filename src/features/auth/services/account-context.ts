import "server-only";
import type { Types } from "mongoose";
import { ONBOARDING_PATH } from "../constants";
import type { UserFields } from "../models/user";

export type AccountContext = {
  user: { id: string; fullName: string; email: string; emailVerified: boolean };
  membership: { weddingId: string; role: "admin" | "manager" } | null;
  nextPath: string;
};

/**
 * The safe account summary returned by login and `/api/auth/me`
 * (docs/API-DESIGN.md §2). Wedding membership arrives with WED; until then
 * every signed-in organizer is sent to onboarding.
 */
export function getAccountContext(
  user: Pick<UserFields, "fullName" | "email" | "emailVerifiedAt"> & {
    _id: Types.ObjectId;
  },
): AccountContext {
  return {
    user: {
      id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
      emailVerified: Boolean(user.emailVerifiedAt),
    },
    membership: null,
    nextPath: ONBOARDING_PATH,
  };
}
