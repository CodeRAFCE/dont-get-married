import { RESET_LINK_LIFETIME_MINUTES, type LoginNotice } from "./constants";
import type { AuthError } from "./client/auth-client";

export type AuthScreen =
  "login" | "register" | "forgotPassword" | "resetPassword";
export type GoogleIntent = "login" | "register";
export type GoogleResult = "cancelled" | "failed";

export type BrandStatement = {
  lead: string;
  emphasis: string;
  note: string;
};

export const BRAND_STATEMENTS: Record<AuthScreen, BrandStatement> = {
  login: {
    lead: "Every meaningful moment,",
    emphasis: "thoughtfully planned.",
    note: "Your wedding workspace, just as your family left it.",
  },
  register: {
    lead: "Your wedding journey",
    emphasis: "starts here.",
    note: "One shared space for every ceremony, guest and memory, from the first list to the last photograph.",
  },
  forgotPassword: {
    lead: "A small detour,",
    emphasis: "back to planning.",
    note: "We'll help you back into your wedding workspace, just as your family left it.",
  },
  resetPassword: {
    lead: "A fresh key,",
    emphasis: "safely kept.",
    note: "Choose a new password to keep your wedding workspace private to your family.",
  },
};

export const BRAND_TAGLINE = "Plan · Invite · Celebrate · Remember";
export const HOME_LINK_LABEL = "Make My Marriage — home";

export const GUEST_NOTE =
  "Here for a wedding invitation? Just open your personal invitation link. Guests don't need an account.";

export type AlertKind = "error" | "warning" | "info" | "success";
export type AlertAction = "retry" | "resend" | "accountLinks";

export type AlertContent = {
  kind: AlertKind;
  title: string;
  body: string;
  /** Short reference such as "Error 500", shown under the body. */
  reference?: string;
  action?: AlertAction;
};

/** One numbered instruction; `strong` names the button in the email. */
export type EmailStep = { before: string; strong?: string; after?: string };

export const VERIFY_EMAIL_STEPS: EmailStep[] = [
  { before: "Open the email from Make My Marriage." },
  { before: "Select ", strong: "Verify email", after: " to confirm it's you." },
  {
    before:
      "Then set up your wedding, or accept an invitation to help plan one.",
  },
];

export const RESET_EMAIL_STEPS: EmailStep[] = [
  { before: "Open the email from Make My Marriage." },
  { before: "Select ", strong: "Reset password", after: "." },
  { before: "Choose a new password, then log in." },
];

function serverAlert(
  error: AuthError,
  action: string,
  keep: string,
): AlertContent {
  return {
    kind: "error",
    title: "Something went wrong on our side",
    body: `We couldn't ${action} just now. ${keep}`,
    reference: error.status ? `Error ${error.status}` : undefined,
    action: "retry",
  };
}

function networkAlert(body: string): AlertContent {
  return {
    kind: "warning",
    title: "We couldn't connect",
    body,
    action: "retry",
  };
}

function rateLimitAlert(body: string): AlertContent {
  return { kind: "warning", title: "Too many requests", body };
}

export const LOGIN_NOTICE_ALERTS: Record<LoginNotice, AlertContent> = {
  "account-created": {
    kind: "success",
    title: "Your account is ready",
    body: "Log in with the password you just created.",
  },
  "signed-out": {
    kind: "info",
    title: "You've signed out",
    body: "Log in again whenever you're ready to keep planning.",
  },
  "login-required": {
    kind: "info",
    title: "Please log in to continue",
    body: "You'll go straight back to where you were.",
  },
};

export function loginAlert(error: AuthError, email: string): AlertContent {
  switch (error.code) {
    case "INVALID_CREDENTIALS":
      return {
        kind: "error",
        title: "That email and password don't match",
        body: "Check them and try again, or reset your password.",
      };
    case "EMAIL_NOT_VERIFIED":
      return {
        kind: "warning",
        title: "Please verify your email first",
        body: `We sent a verification link to ${email}. Open it to finish setting up your account.`,
        action: "resend",
      };
    case "RATE_LIMITED":
      return rateLimitAlert(
        error.retryAfterSeconds
          ? "You've tried to log in several times. You can try again when the timer on the button runs out."
          : "You've tried to log in several times. Wait a few minutes, then try again.",
      );
    case "NETWORK_ERROR":
      return networkAlert("Check your internet connection, then try again.");
    default:
      return serverAlert(
        error,
        "log you in",
        "Your details are still here, so you can try again.",
      );
  }
}

export function verificationResentAlert(email: string): AlertContent {
  return {
    kind: "success",
    title: "Verification email sent",
    body: `Check ${email}, including your spam or promotions folder.`,
  };
}

export function registerAlert(error: AuthError): AlertContent {
  switch (error.code) {
    case "ACCOUNT_CONFLICT":
      return {
        kind: "error",
        title: "We couldn't create an account with these details",
        body: "If you've signed up before, log in instead or reset your password.",
        action: "accountLinks",
      };
    case "RATE_LIMITED":
      return rateLimitAlert(
        "You've tried several times in a short while. Wait a few minutes, then try again.",
      );
    case "NETWORK_ERROR":
      return networkAlert(
        "Check your internet connection, then try again. Your details are still here.",
      );
    default:
      return serverAlert(
        error,
        "create your account",
        "Your details are still here, so you can try again.",
      );
  }
}

export function verificationResendAlert(
  result: { ok: true } | { ok: false; error: AuthError },
): AlertContent {
  if (result.ok) {
    return {
      kind: "success",
      title: "Verification email sent again",
      body: "It can take a minute or two to arrive.",
    };
  }
  if (result.error.code === "RATE_LIMITED") {
    return rateLimitAlert(
      "Wait a few minutes before asking for another email.",
    );
  }
  return {
    kind: "error",
    title: "We couldn't send the verification email",
    body: "Your account is ready, but the email didn't go out. Please send it again.",
  };
}

export function forgotPasswordAlert(error: AuthError): AlertContent {
  switch (error.code) {
    case "RATE_LIMITED":
      return rateLimitAlert(
        "You've asked for several links in a short time. Wait a few minutes, then try again.",
      );
    case "NETWORK_ERROR":
      return networkAlert("Check your internet connection, then try again.");
    default:
      return serverAlert(
        error,
        "send the link",
        "Your email is still here, so you can try again.",
      );
  }
}

export function resetLinkResendAlert(
  result: { ok: true } | { ok: false; error: AuthError },
): AlertContent {
  if (result.ok) {
    return {
      kind: "success",
      title: "Another link is on its way",
      body: "Only the newest link works, so open the latest email.",
    };
  }
  if (result.error.code === "RATE_LIMITED") {
    return rateLimitAlert("Wait a few minutes before asking for another link.");
  }
  return {
    kind: "error",
    title: "We couldn't send another link",
    body: "Check your connection and try again in a moment.",
  };
}

export function resetPasswordAlert(error: AuthError): AlertContent {
  if (error.code === "NETWORK_ERROR") {
    return networkAlert("Check your internet connection, then try again.");
  }
  return serverAlert(
    error,
    "update your password",
    "Nothing has changed, so you can try again.",
  );
}

export function resetLinkCheckAlert(error: AuthError): AlertContent {
  if (error.code === "NETWORK_ERROR") {
    return networkAlert("Check your internet connection, then try again.");
  }
  return serverAlert(
    error,
    "check your reset link",
    "Your link hasn't been used, so you can try again.",
  );
}

export const RESET_LINK_EXPIRED_BODY = `Reset links work for ${RESET_LINK_LIFETIME_MINUTES} minutes. Ask for a new one and we'll email it to you.`;

export function googleAlert(
  intent: GoogleIntent,
  result: GoogleResult,
): AlertContent {
  const fallback =
    intent === "login"
      ? "log in with your email and password"
      : "create an account with your email";
  if (result === "cancelled") {
    return {
      kind: "info",
      title: `Google sign-${intent === "login" ? "in" : "up"} was cancelled`,
      body: `You can try again, or ${fallback}.`,
    };
  }
  return {
    kind: "error",
    title:
      intent === "login"
        ? "We couldn't sign you in with Google"
        : "We couldn't connect your Google account",
    body: `Please try again, or ${fallback}.`,
  };
}

export function parseGoogleResult(value: unknown): GoogleResult | undefined {
  return value === "cancelled" || value === "failed" ? value : undefined;
}
