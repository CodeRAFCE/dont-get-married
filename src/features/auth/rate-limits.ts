import type { RateLimitRule } from "@/lib/rate-limit/rate-limit";

const MINUTE = 60;
const HOUR = 60 * MINUTE;

/** Limits for the public account routes. Identifiers are hashed in storage. */
export const AUTH_RATE_LIMITS = {
  /** Failed sign-ins for one email from one address. */
  loginFailures: {
    bucket: "login:email-ip",
    limit: 10,
    windowSeconds: 15 * MINUTE,
  },
  loginPerIp: { bucket: "login:ip", limit: 50, windowSeconds: 15 * MINUTE },
  registerPerIp: { bucket: "register:ip", limit: 10, windowSeconds: HOUR },
  /** Verification and reset emails to one address. */
  emailPerAddress: {
    bucket: "email:address",
    limit: 3,
    windowSeconds: 15 * MINUTE,
  },
  emailPerIp: { bucket: "email:ip", limit: 20, windowSeconds: HOUR },
  /** Verify, reset check and reset submissions. */
  tokenPerIp: { bucket: "token:ip", limit: 20, windowSeconds: 15 * MINUTE },
  /** Google sign-in starts and callbacks from one address. */
  googlePerIp: { bucket: "google:ip", limit: 30, windowSeconds: 15 * MINUTE },
} satisfies Record<string, RateLimitRule>;
