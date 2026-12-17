import "server-only";
import { ActivityLog } from "@/features/activity/models/activity-log";
import { connectToDatabase } from "@/lib/database/connect";
import { OrganizerInvite } from "../models/organizer-invite";
import { Wedding } from "../models/wedding";
import { WeddingMember } from "../models/wedding-member";

/**
 * Builds the collections and unique indexes before a write depends on them,
 * such as the one-membership-per-user guard. Each model initializes once.
 */
export async function ensureWeddingIndexes() {
  await connectToDatabase();
  await Promise.all([
    Wedding.init(),
    WeddingMember.init(),
    OrganizerInvite.init(),
    ActivityLog.init(),
  ]);
}
