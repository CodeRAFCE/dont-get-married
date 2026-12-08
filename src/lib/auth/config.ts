import "server-only";
import { z } from "zod";

const authConfigSchema = z.object({
  // At least 32 bytes of entropy, for example 43 base64url characters.
  JWT_SECRET: z.string().trim().min(32),
  APP_BASE_URL: z
    .string()
    .trim()
    .pipe(z.url({ protocol: /^https?$/ })),
});

export type AuthConfig = {
  jwtSecret: Uint8Array;
  /** Origin of the app, such as `https://makemymarriage.com`. */
  appOrigin: string;
  /** Base URL used to build links in emails, without a trailing slash. */
  appBaseUrl: string;
  /** Mark cookies `Secure` when the app is served over HTTPS. */
  secureCookies: boolean;
};

/** Reads auth settings on every call so tests can change the environment. */
export function getAuthConfig(): AuthConfig {
  const config = authConfigSchema.safeParse(process.env);
  if (!config.success) {
    const invalid = config.error.issues.map((issue) => issue.path.join("."));
    throw new Error(`Check auth configuration: ${invalid.join(", ")}.`);
  }

  const baseUrl = new URL(config.data.APP_BASE_URL);
  return {
    jwtSecret: new TextEncoder().encode(config.data.JWT_SECRET),
    appOrigin: baseUrl.origin,
    appBaseUrl: config.data.APP_BASE_URL.replace(/\/+$/, ""),
    secureCookies: baseUrl.protocol === "https:",
  };
}

/**
 * Email verification is off until the verification screen ships: new
 * accounts are marked verified and login skips the check. Set
 * `EMAIL_VERIFICATION=required` to turn it on.
 */
export function isEmailVerificationRequired() {
  return process.env.EMAIL_VERIFICATION?.trim() === "required";
}
