import "server-only";
import type { ClientSession, Types } from "mongoose";
import { ActivityLog } from "../models/activity-log";

type ActivityEntry = {
  weddingId: Types.ObjectId;
  actor: {
    id: Types.ObjectId;
    name: string;
    role: "admin" | "manager";
  };
  module: string;
  action: string;
  entityType: string;
  entityId: Types.ObjectId;
  description: string;
};

/**
 * Records one organizer action (FR-LOG-001). Pass the transaction `session`
 * so the record commits or rolls back together with the change it describes.
 */
export async function recordActivity(
  entry: ActivityEntry,
  session?: ClientSession,
) {
  await ActivityLog.create(
    [
      {
        weddingId: entry.weddingId,
        actorType: "organizer",
        actorId: entry.actor.id,
        actorName: entry.actor.name,
        actorRole: entry.actor.role,
        module: entry.module,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        description: entry.description,
      },
    ],
    { session },
  );
}
