import { afterEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/database/connect";

const mockMongoose = vi.hoisted(() => ({
  connect: vi.fn(),
  readyState: 0,
}));

vi.mock("server-only", () => ({}));
vi.mock("mongoose", async () => {
  const { EventEmitter } = await import("node:events");
  return {
    default: {
      ...mockMongoose,
      connection: Object.defineProperty(new EventEmitter(), "readyState", {
        get: () => mockMongoose.readyState,
      }),
    },
  };
});

afterEach(() => {
  vi.unstubAllEnvs();
  mockMongoose.connect.mockReset();
  mongoose.connection.emit("close");
  mockMongoose.readyState = 0;
});

function configureTestDatabase() {
  vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:27017");
  vi.stubEnv("MONGODB_DB", "mmm_test");
  vi.stubEnv("MONGODB_MAX_POOL_SIZE", undefined);
}

describe("connectToDatabase", () => {
  it("reports missing configuration without opening a connection", async () => {
    vi.stubEnv("MONGODB_URI", "");
    vi.stubEnv("MONGODB_DB", " ");
    vi.stubEnv("MONGODB_MAX_POOL_SIZE", undefined);

    await expect(connectToDatabase()).rejects.toThrow(
      "Check MongoDB configuration: MONGODB_URI, MONGODB_DB.",
    );
    expect(mockMongoose.connect).not.toHaveBeenCalled();
  });

  it("shares an in-flight connection and reuses the connected client", async () => {
    configureTestDatabase();
    mockMongoose.connect.mockImplementation(async () => {
      mockMongoose.readyState = 1;
      return mongoose;
    });

    await expect(
      Promise.all([connectToDatabase(), connectToDatabase()]),
    ).resolves.toEqual([mongoose, mongoose]);
    await expect(connectToDatabase()).resolves.toBe(mongoose);
    expect(mockMongoose.connect).toHaveBeenCalledExactlyOnceWith(
      "mongodb://127.0.0.1:27017",
      { dbName: "mmm_test", maxPoolSize: 5, minPoolSize: 0 },
    );
  });

  it("reuses the driver across a transient disconnect and recovery", async () => {
    configureTestDatabase();
    mockMongoose.connect.mockResolvedValue(mongoose);
    await connectToDatabase();

    mockMongoose.readyState = 0;
    mongoose.connection.emit("disconnected");
    await expect(connectToDatabase()).resolves.toBe(mongoose);
    mockMongoose.readyState = 1;
    mongoose.connection.emit("reconnected");
    await expect(connectToDatabase()).resolves.toBe(mongoose);
    expect(mockMongoose.connect).toHaveBeenCalledTimes(1);
  });

  it("reopens an intentionally closed connection with the configured pool size", async () => {
    configureTestDatabase();
    vi.stubEnv("MONGODB_MAX_POOL_SIZE", "8");
    mockMongoose.connect.mockResolvedValue(mongoose);
    await connectToDatabase();
    mongoose.connection.emit("close");
    await connectToDatabase();

    expect(mockMongoose.connect).toHaveBeenCalledTimes(2);
    expect(mockMongoose.connect).toHaveBeenLastCalledWith(
      "mongodb://127.0.0.1:27017",
      { dbName: "mmm_test", maxPoolSize: 8, minPoolSize: 0 },
    );
  });

  it("rejects an invalid pool size before connecting", async () => {
    configureTestDatabase();
    vi.stubEnv("MONGODB_MAX_POOL_SIZE", "0");
    await expect(connectToDatabase()).rejects.toThrow("MONGODB_MAX_POOL_SIZE");
    expect(mockMongoose.connect).not.toHaveBeenCalled();
  });

  it("can retry after a connection failure", async () => {
    configureTestDatabase();
    mockMongoose.connect
      .mockRejectedValueOnce(new Error("Connection failed"))
      .mockResolvedValueOnce(mongoose);

    await expect(connectToDatabase()).rejects.toThrow("Connection failed");
    await expect(connectToDatabase()).resolves.toBe(mongoose);
    expect(mockMongoose.connect).toHaveBeenCalledTimes(2);
  });
});
