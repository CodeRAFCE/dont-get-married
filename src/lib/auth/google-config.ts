import "server-only";
import { z } from "zod";
import { getAuthConfig } from "./config";

const googleConfigSchema = z.object({
  GOOGLE_CLIENT_ID: z.string().trim().min(1),
  GOOGLE_CLIENT_SECRET: z.string().trim().min(1),
});

export type GoogleConfig = {
  clientId: string;
  clientSecret: string;
  /** Must match an authorized redirect URI in Google Cloud. */
  redirectUri: string;
};

/** Reads Google OAuth settings on every call so tests can change them. */
export function getGoogleConfig(): GoogleConfig {
  const config = googleConfigSchema.safeParse(process.env);
  if (!config.success) {
    const invalid = config.error.issues.map((issue) => issue.path.join("."));
    throw new Error(
      `Check Google sign-in configuration: ${invalid.join(", ")}.`,
    );
  }
  return {
    clientId: config.data.GOOGLE_CLIENT_ID,
    clientSecret: config.data.GOOGLE_CLIENT_SECRET,
    redirectUri: `${getAuthConfig().appBaseUrl}/api/auth/google/callback`,
  };
}
