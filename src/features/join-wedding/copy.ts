import type { OrganizerRole } from "@/features/wedding/constants";
import type { UnavailableReason } from "./types";

export const PAGE = {
  label: "Join a wedding",
  kicker: "Join a wedding",
  allInvitations: "All invitations",
};

export const ROLE_LABELS: Record<OrganizerRole, string> = {
  admin: "Admin",
  manager: "Manager",
};

export const ROLE_TEXT: Record<OrganizerRole, string> = {
  admin:
    "Admins can do everything, including managing organisers and wedding settings.",
  manager:
    "Managers plan events, tasks, expenses, guests and vendors. Only admins manage organisers and wedding settings.",
};

/** "an admin", "a manager" */
export function roleWithArticle(role: OrganizerRole) {
  return role === "admin" ? "an admin" : "a manager";
}

export const BACK = {
  settings: "Back to account settings",
  dashboard: "Back to your dashboard",
  setup: "Back to wedding setup",
};

export const CHECKING = {
  title: "Looking for",
  accent: "invitations…",
  status: "Checking for invitations",
};

export const WAITING = {
  title: "Waiting for an",
  accent: "invitation.",
  lead: "To join a wedding that's already set up, one of its admins invites you from Organisers, using the email you registered with.",
  emailLabel: "Your registered email",
  copy: "Copy email",
  copied: "Copied",
  /** `bold` is the name of a place in the app, shown in bold. */
  steps: [
    {
      before:
        "Send this email to the couple, or whoever is an admin of the wedding.",
    },
    {
      before: "They invite you from ",
      bold: "Organisers",
      after: " in their wedding.",
    },
    { before: "Open the link in their email, or check here." },
  ] as { before: string; bold?: string; after?: string }[],
  checked: "No invitations yet · checked just now",
  checkFailed: {
    title: "We couldn't check right now",
    body: "Check your connection and try again.",
  },
  check: "Check for invitations",
  checking: "Checking…",
  createPrompt: "Planning a wedding of your own?",
  create: "Create a wedding",
};

export function membershipNote(coupleLabel: string) {
  return `You belong to ${coupleLabel}'s wedding. Before you can accept an invitation, you'll need to leave or remove it from Account settings.`;
}

/** "You've been invited." or "You have 2 invitations." */
export function listHeading(count: number) {
  return count > 1
    ? { title: `You have ${count}`, accent: "invitations." }
    : { title: "You've been", accent: "invited." };
}

export const LIST = {
  lead: "Open an invitation to see the details before you join. Your role is set by the organiser who invited you.",
  label: "Pending invitations",
  view: "View invitation",
};

export function viewInvitationLabel(coupleLabel: string) {
  return `View invitation to ${coupleLabel}'s wedding`;
}

export function sentToNote(email: string) {
  return `Invitations are sent to ${email}`;
}

export const INVITE = {
  kicker: "Organiser invitation",
  title: "You're invited to",
  accent: "help plan.",
  invitedBy: "Invited by",
  yourRole: "Your role",
  ready: {
    title: "You're ready to join.",
    body: "You no longer belong to another wedding. Leaving didn't accept this invitation; that's a separate step, below.",
  },
  member: {
    title: "You already belong to a wedding.",
    body: "To accept this invitation, you must first leave or remove your current wedding.",
  },
  separate:
    "Leaving and joining are separate steps. This invitation will still be here when you come back, unless it expires or is withdrawn.",
  failedTitle: "We couldn't accept the invitation",
  failedBody: "Nothing has changed. Please try again.",
  failedBodyDeparted:
    "Nothing else changed. You're not in a wedding right now, so you can try again, wait for another invitation or set up your own wedding.",
  notNow: "Not now",
  manage: "Manage current membership",
  accept: "Accept invitation",
  accepting: "Joining…",
};

export function roleNote(role: OrganizerRole, inviterFirstName: string) {
  return `${ROLE_TEXT[role]} Set by ${inviterFirstName}; an admin can change it after you join.`;
}

/** "You're an admin" */
export function currentRoleText(role: OrganizerRole) {
  return `You're ${roleWithArticle(role)}`;
}

export function signedInAs(email: string) {
  return `Signed in as ${email}`;
}

export const SUCCESS = {
  kicker: "You're in",
  title: "Welcome to the",
  accent: "family.",
  dashboard: "Go to the dashboard",
};

export function joinedText(coupleLabel: string, role: OrganizerRole) {
  return `You've joined ${coupleLabel}'s wedding as ${roleWithArticle(role)}.`;
}

type UnavailableCopy = {
  title: string;
  body: (details: {
    email: string;
    invitedEmailHint?: string;
    coupleLabel?: string;
  }) => string;
  action: "dashboard" | "login" | "check";
};

export const UNAVAILABLE: Record<UnavailableReason, UnavailableCopy> = {
  alreadyJoined: {
    title: "You're already part of this wedding",
    body: ({ coupleLabel }) =>
      `You joined ${coupleLabel ? `${coupleLabel}'s wedding` : "this wedding"} earlier, so there's nothing to accept.`,
    action: "dashboard",
  },
  expired: {
    title: "This invitation has expired",
    body: () =>
      "Invitations stay open for a limited time. Ask the person who invited you to send a new one.",
    action: "check",
  },
  revoked: {
    title: "This invitation was withdrawn",
    body: () =>
      "The organiser who sent it has cancelled it. If that's a mistake, ask them to invite you again.",
    action: "check",
  },
  wrongEmail: {
    title: "This invitation is for a different email",
    body: ({ email, invitedEmailHint }) =>
      `It was sent to ${invitedEmailHint ?? "another email"}, but you're signed in as ${email}. Log in with the invited email, or ask for a new invitation to this one.`,
    action: "login",
  },
  invalid: {
    title: "This invitation link doesn't work",
    body: () =>
      "The link may be incomplete. Open it again from the email, or ask for a new invitation.",
    action: "check",
  },
};

export const UNAVAILABLE_ACTIONS = {
  dashboard: "Go to the dashboard",
  login: "Log in with the invited email",
  check: "Check for other invitations",
  checkDeparted: "Wait for another invitation",
  departedNote:
    "You no longer belong to another wedding. You can wait for a new invitation or set up a wedding of your own.",
};

export const TOASTS = {
  copied: "Email copied",
  copyFailed: "Couldn't copy. Select the email and copy it yourself.",
  openFailed:
    "We couldn't open that invitation. Check your connection and try again.",
  signOutFailed:
    "We couldn't sign you out. Check your connection and try again.",
};

/** "You have 1 invitation", "You have 2 invitations" */
export function foundToast(count: number) {
  return `You have ${count} ${count === 1 ? "invitation" : "invitations"}`;
}
