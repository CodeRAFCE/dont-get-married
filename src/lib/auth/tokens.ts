import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** 32 random bytes, encoded as 43 base64url characters. */
export function generateToken() {
  return randomBytes(32).toString("base64url");
}

/** Only this digest is stored; the raw token lives in the email or cookie. */
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
