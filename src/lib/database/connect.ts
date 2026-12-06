import "server-only";
import mongoose from "mongoose";
import { z } from "zod";

const databaseConfig = z.object({
  MONGODB_URI: z.string().trim().min(1),
  MONGODB_DB: z.string().trim().min(1),
});

declare global {
  var mmmMongoConnection: Promise<typeof mongoose> | undefined;
}

export async function connectToDatabase() {
  if (globalThis.mmmMongoConnection) {
    return globalThis.mmmMongoConnection;
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  const config = databaseConfig.safeParse(process.env);
  if (!config.success) {
    const missing = config.error.issues.map((issue) => issue.path.join("."));
    throw new Error(`Set ${missing.join(" and ")} to connect to MongoDB.`);
  }

  globalThis.mmmMongoConnection = mongoose
    .connect(config.data.MONGODB_URI, { dbName: config.data.MONGODB_DB })
    .finally(() => {
      globalThis.mmmMongoConnection = undefined;
    });

  return globalThis.mmmMongoConnection;
}
