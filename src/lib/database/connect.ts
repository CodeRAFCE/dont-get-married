import "server-only";
import mongoose from "mongoose";
import { z } from "zod";

const databaseConfig = z.object({
  MONGODB_URI: z.string().trim().min(1),
  MONGODB_DB: z.string().trim().min(1),
  MONGODB_MAX_POOL_SIZE: z
    .string()
    .trim()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.number().int().positive())
    .prefault("5"),
});

declare global {
  var mmmMongoConnection: Promise<typeof mongoose> | undefined;
}

export async function connectToDatabase() {
  if (globalThis.mmmMongoConnection) {
    return globalThis.mmmMongoConnection;
  }

  const config = databaseConfig.safeParse(process.env);
  if (!config.success) {
    const invalid = config.error.issues.map((issue) => issue.path.join("."));
    throw new Error(`Check MongoDB configuration: ${invalid.join(", ")}.`);
  }

  globalThis.mmmMongoConnection = mongoose
    .connect(config.data.MONGODB_URI, {
      dbName: config.data.MONGODB_DB,
      maxPoolSize: config.data.MONGODB_MAX_POOL_SIZE,
      minPoolSize: 0,
    })
    .then((client) => {
      // The driver handles transient disconnects. Only clear a successful connection on close.
      client.connection.once("close", () => {
        globalThis.mmmMongoConnection = undefined;
      });
      return client;
    })
    .catch((error: unknown) => {
      globalThis.mmmMongoConnection = undefined;
      throw error;
    });

  return globalThis.mmmMongoConnection;
}
