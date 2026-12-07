/** Application paths shared by more than one feature. */
export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  /** Placeholder until WED onboarding ships. */
  onboarding: "/onboarding",
  /** Legal pages are added after the auth phase; links 404 until then. */
  terms: "/terms",
  privacy: "/privacy",
} as const;
