import { afterEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/database/connect";

const mockMongoose = vi.hoisted(() => ({
  connect: vi.fn(),
  connection: { readyState: 0 },
}));

vi.mock("server-only", () => ({}));
vi.mock("mongoose", () => ({ default: mockMongoose }));

afterEach(() => {
  vi.unstubAllEnvs();
  mockMongoose.connect.mockReset();
  mockMongoose.connection.readyState = 0;
});

function configureTestDatabase() {
  vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:27017");
  vi.stubEnv("MONGODB_DB", "mmm_test");
}

describe("connectToDatabase", () => {
  it("reports missing configuration without opening a connection", async () => {
    vi.stubEnv("MONGODB_URI", "");
    vi.stubEnv("MONGODB_DB", " ");

    await expect(connectToDatabase()).rejects.toThrow(
      "Set MONGODB_URI and MONGODB_DB to connect to MongoDB.",
    );
    expect(mockMongoose.connect).not.toHaveBeenCalled();
  });

  it("shares an in-flight connection and reuses the connected client", async () => {
    configureTestDatabase();
    mockMongoose.connect.mockImplementation(async () => {
      mockMongoose.connection.readyState = 1;
      return mongoose;
    });

    await expect(
      Promise.all([connectToDatabase(), connectToDatabase()]),
    ).resolves.toEqual([mongoose, mongoose]);
    await expect(connectToDatabase()).resolves.toBe(mongoose);
    expect(mockMongoose.connect).toHaveBeenCalledExactlyOnceWith(
      "mongodb://127.0.0.1:27017",
      { dbName: "mmm_test" },
    );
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
