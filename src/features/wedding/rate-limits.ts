import type { RateLimitRule } from "@/lib/rate-limit/rate-limit";

const DAY = 24 * 60 * 60;

/** Limits for the organizer routes. Identifiers are hashed in storage. */
export const WEDDING_RATE_LIMITS = {
  /** Invitations and resends sent by one admin. */
  invitePerAdmin: { bucket: "invite:admin", limit: 50, windowSeconds: DAY },
} satisfies Record<string, RateLimitRule>;
