import type { RateLimitRule } from "@/lib/rate-limit/rate-limit";

const DAY = 24 * 60 * 60;
const HOUR = 60 * 60;

/** Limits for the organizer routes. Identifiers are hashed in storage. */
export const WEDDING_RATE_LIMITS = {
  /** Invitations and resends sent by one admin. */
  invitePerAdmin: { bucket: "invite:admin", limit: 50, windowSeconds: DAY },
  /** Preview invitation checks per user. */
  previewPerUser: {
    bucket: "invite-preview:user",
    limit: 60,
    windowSeconds: HOUR,
  },
  /** Accept invitation attempts per user. */
  acceptPerUser: {
    bucket: "invite-accept:user",
    limit: 20,
    windowSeconds: HOUR,
  },
} satisfies Record<string, RateLimitRule>;
