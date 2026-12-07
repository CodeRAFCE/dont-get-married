import { afterAll, beforeAll, beforeEach, vi } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { connectToDatabase } from "@/lib/database/connect";
import { clearOutbox } from "./email-outbox";

export const APP_ORIGIN = "http://127.0.0.1:3000";

/**
 * Starts a one-node replica set for the test file, points the app's config
 * at it and empties every collection before each test.
 */
export function setupTestDatabase() {
  let replSet: MongoMemoryReplSet;

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: "wiredTiger" },
    });
    vi.stubEnv("MONGODB_URI", replSet.getUri());
    vi.stubEnv("MONGODB_DB", "mmm_test");
    vi.stubEnv("JWT_SECRET", "test-secret-that-is-at-least-32-characters-long");
    vi.stubEnv("APP_BASE_URL", APP_ORIGIN);
    await connectToDatabase();
  });

  beforeEach(async () => {
    clearOutbox();
    const { collections } = mongoose.connection;
    await Promise.all(
      Object.values(collections).map((collection) => collection.deleteMany({})),
    );
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await replSet?.stop();
    vi.unstubAllEnvs();
  });
}
