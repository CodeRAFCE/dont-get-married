import "server-only";
import type { Types } from "mongoose";
import { getCurrentMembership } from "@/features/wedding/services/membership";
import { ROUTES } from "@/lib/routes";
import { ONBOARDING_PATH } from "../constants";
import type { UserFields } from "../models/user";

export type AccountContext = {
  user: { id: string; fullName: string; email: string; emailVerified: boolean };
  /** `id` is what `POST /api/wedding/leave` expects as `membershipId`. */
  membership: {
    id: string;
    weddingId: string;
    role: "admin" | "manager";
  } | null;
  nextPath: string;
};

/**
 * The safe account summary returned by login and `/api/auth/me`
 * (docs/API-DESIGN.md §2). A member goes straight to their dashboard; an
 * account without a wedding goes to onboarding (FR-AUTH-004).
 */
export async function getAccountContext(
  user: Pick<UserFields, "fullName" | "email" | "emailVerifiedAt"> & {
    _id: Types.ObjectId;
  },
): Promise<AccountContext> {
  const current = await getCurrentMembership(user._id);
  return {
    user: {
      id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
      emailVerified: Boolean(user.emailVerifiedAt),
    },
    membership: current
      ? {
          id: current.membership._id.toString(),
          weddingId: current.wedding._id.toString(),
          role: current.membership.role,
        }
      : null,
    nextPath: current ? ROUTES.dashboard : ONBOARDING_PATH,
  };
}
