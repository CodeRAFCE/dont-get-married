import "server-only";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/database/connect";
import { ApiError } from "@/lib/http/responses";
import { maskEmail } from "../format";
import { User, hasVerifiedMailbox } from "../models/user";

/** Whether the account `/verify-email` is waiting for has confirmed its email. */
export async function getVerificationStatus(userId: string | null) {
  if (userId && isValidObjectId(userId)) {
    await connectToDatabase();
    const user = await User.findOne({ _id: userId, status: "active" }).lean();
    if (user) {
      return {
        verified: hasVerifiedMailbox(user),
        maskedEmail: maskEmail(user.email),
      };
    }
  }
  throw new ApiError(
    401,
    "UNAUTHENTICATED",
    "There's no account waiting for verification in this browser.",
  );
}
