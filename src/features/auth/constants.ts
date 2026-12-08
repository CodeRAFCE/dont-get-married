import { ROUTES } from "@/lib/routes";

/** Element ids for form fields; error and hint ids derive from these. */
export const FIELD_IDS = {
  fullName: "full-name",
  email: "email",
  password: "password",
  newPassword: "new-password",
  confirmPassword: "confirm-password",
} as const;

export function errorIdFor(fieldId: string) {
  return `${fieldId}-error`;
}

/** Wait before another password reset link can be requested. */
export const RESEND_COOLDOWN_SECONDS = 60;

/** Pause on a success screen before moving on. */
export const REDIRECT_DELAY_MS = 1200;

/** How long a reset link works. Keep in step with the auth API (D-12). */
export const RESET_LINK_LIFETIME_MINUTES = 60;

/** How long an email verification link works (D-12 proposed default). */
export const VERIFY_LINK_LIFETIME_HOURS = 24;

/** Path of the email verification screen, linked from the email. */
export const VERIFY_EMAIL_PATH = ROUTES.verifyEmail;

/** Where a signed-in organizer without a wedding goes next (WED, V0.1). */
export const ONBOARDING_PATH = ROUTES.onboarding;

/**
 * Query parameters shared with the auth API. Google sign-in returns to the
 * screen it started from with `?google=cancelled` or `?google=failed`.
 */
export const GOOGLE_RESULT_PARAM = "google";

/**
 * Google sign-in opens in a popup. Its last page reports back on this
 * BroadcastChannel; the opener reference is not used because Google's pages
 * can sever it (Cross-Origin-Opener-Policy).
 */
export const GOOGLE_POPUP_CHANNEL = "mmm:google-sign-in";
export const GOOGLE_MODE_PARAM = "mode";
export const RESET_TOKEN_PARAM = "token";

/** Same-site page to open after login, such as `/onboarding`. */
export const NEXT_PARAM = "next";

/** Why the login page opened; drives the note above the form. */
export const NOTICE_PARAM = "notice";
export const LOGIN_NOTICES = [
  "account-created",
  "signed-out",
  "login-required",
] as const;
export type LoginNotice = (typeof LOGIN_NOTICES)[number];

/** Hands the new account's email from sign-up to login without the URL. */
export const PREFILL_EMAIL_KEY = "mmm:prefill-email";
