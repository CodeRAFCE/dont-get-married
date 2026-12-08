/** Application paths shared by more than one feature. */
export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  verifyEmail: "/verify-email",
  onboarding: "/onboarding",
  dashboard: "/dashboard",
  /** Events, Account settings and Join a wedding are designed and built next. */
  events: "/events",
  addEvent: "/events?new=1",
  accountSettings: "/account",
  joinWedding: "/join-wedding",
  /** Legal pages are added after the auth phase; links 404 until then. */
  terms: "/terms",
  privacy: "/privacy",
} as const;
