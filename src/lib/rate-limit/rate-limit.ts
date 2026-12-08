import "server-only";
import { createHash } from "node:crypto";
import { connectToDatabase } from "@/lib/database/connect";
import { ApiError } from "@/lib/http/responses";
import { RateLimit } from "./rate-limit-model";

export type RateLimitRule = {
  /** Stable name, such as `login:email-ip`. */
  bucket: string;
  limit: number;
  windowSeconds: number;
};

function windowKey(rule: RateLimitRule, identifier: string, now: number) {
  const windowMs = rule.windowSeconds * 1000;
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const digest = createHash("sha256").update(identifier).digest("hex");
  return {
    key: `${rule.bucket}:${digest}:${windowStart}`,
    resetAt: windowStart + windowMs,
  };
}

function rateLimited(resetAt: number, now: number) {
  return new ApiError(
    429,
    "RATE_LIMITED",
    "Too many attempts. Please wait a moment and try again.",
    { retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)) },
  );
}

/** Atomically adds one hit and returns the window's new count. */
async function increment(rule: RateLimitRule, identifier: string) {
  await connectToDatabase();
  const now = Date.now();
  const { key, resetAt } = windowKey(rule, identifier, now);
  const counter = await RateLimit.findOneAndUpdate(
    { key },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(resetAt) } },
    { upsert: true, returnDocument: "after", lean: true },
  );
  return { count: counter?.count ?? 0, resetAt, now };
}

/**
 * Counts one request and throws `429 RATE_LIMITED` once the window is full.
 * The upsert with `$inc` is atomic, so concurrent requests cannot slip past.
 */
export async function consumeRateLimit(
  rule: RateLimitRule,
  identifier: string,
) {
  const { count, resetAt, now } = await increment(rule, identifier);
  if (count > rule.limit) throw rateLimited(resetAt, now);
}

/** Counts a hit without failing the current request, such as a bad password. */
export async function recordRateLimitHit(
  rule: RateLimitRule,
  identifier: string,
) {
  await increment(rule, identifier);
}

/** Throws `429` if the window is already full, without counting a request. */
export async function assertUnderRateLimit(
  rule: RateLimitRule,
  identifier: string,
) {
  await connectToDatabase();
  const now = Date.now();
  const { key, resetAt } = windowKey(rule, identifier, now);
  const counter = await RateLimit.findOne({ key }).lean();
  if ((counter?.count ?? 0) >= rule.limit) throw rateLimited(resetAt, now);
}

/**
 * Client address for rate limiting. Trusts the first `x-forwarded-for` hop,
 * which is only safe behind a proxy that sets it. Revisit with AWS hosting.
 */
export function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || request.headers.get("x-real-ip")?.trim() || "unknown";
}
