/**
 * Starts the production build for Playwright against a throwaway in-memory
 * MongoDB replica set (accepting an invitation uses a transaction) holding three
 * verified organizer accounts, so e2e tests can sign in through the real login
 * API without touching Atlas or sending email.
 *
 * Usage: node tests/e2e/support/server.mjs <host> <port> [start|dev]
 * `dev` runs `next dev` instead, for checking UI changes by hand.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { hash } from "@node-rs/argon2";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
import inviteAccounts from "./e2e-invite-accounts.json" with { type: "json" };
import e2eAccount from "./e2e-account.json" with { type: "json" };

const [host = "127.0.0.1", port = "3100", mode = "start"] =
  process.argv.slice(2);
if (mode !== "start" && mode !== "dev") {
  throw new Error(`Unknown mode "${mode}". Use "start" or "dev".`);
}
const databaseName = "mmm-e2e";

const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
const uri = replSet.getUri();

await mongoose.connect(uri, { dbName: databaseName });

async function userDocument(account) {
  return {
    fullName: account.fullName,
    email: account.email,
    emailNormalized: account.email.toLowerCase(),
    mailboxConfirmed: true,
    emailVerifiedAt: new Date(),
    passwordHash: await hash(account.password),
    status: "active",
    authVersion: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

await mongoose.connection
  .collection("users")
  .insertMany([
    await userDocument(e2eAccount),
    await userDocument(inviteAccounts.admin),
    await userDocument(inviteAccounts.invitee),
  ]);
await mongoose.disconnect();

const nextBin = createRequire(import.meta.url).resolve("next/dist/bin/next");
const server = spawn(
  process.execPath,
  [nextBin, mode, "--hostname", host, "--port", port],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      MONGODB_URI: uri,
      MONGODB_DB: databaseName,
      APP_BASE_URL: `http://${host}:${port}`,
      // Blank, not unset: Next.js keeps a variable the process already has, so
      // a real key in .env.local can never send email from e2e runs.
      RESEND_API_KEY: "",
      JWT_SECRET:
        process.env.JWT_SECRET ?? "e2e-only-secret-not-used-anywhere-else-0000",
    },
  },
);

async function shutdown(code = 0) {
  server.kill();
  await replSet.stop();
  process.exit(code);
}

server.on("exit", (code) => void shutdown(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => void shutdown(0));
}
