import { formatShortDate } from "@/lib/dates";
import type { OrganizerRole, WorkspaceWedding } from "./types";

export const ROLE_LABELS: Record<OrganizerRole, string> = {
  admin: "Admin",
  manager: "Manager",
};

export const SIDEBAR = {
  label: "Wedding workspace",
  nav: "Main",
  close: "Close navigation",
  collapse: "Collapse sidebar",
  expand: "Expand sidebar",
  expandShort: "Expand",
  signOut: "Sign out",
} as const;

export const TOPBAR = {
  openNav: "Open navigation",
  quickActions: "Quick actions",
  newLabel: "New",
  addEvent: "Add event",
  accountMenu: "Account menu",
  account: "Account",
  accountSettings: "Account settings",
  signOut: "Sign out",
  signingOut: "Signing out…",
} as const;

export const NO_ACCESS = {
  title: "You no longer have access to this wedding.",
  body: "Your organiser access may have been removed by a wedding admin. If you think this is a mistake, ask one of the wedding's admins to invite you again.",
  signOut: "Sign out",
  home: "Back to home",
} as const;

/** "Ananya & Kabir" */
export function coupleName(wedding: WorkspaceWedding) {
  return `${wedding.partnerOneName} & ${wedding.partnerTwoName}`;
}

/** "14 Feb 2027 · Udaipur", or the date alone. */
export function weddingSubline(wedding: WorkspaceWedding) {
  const date = formatShortDate(wedding.weddingDate);
  return wedding.location ? `${date} · ${wedding.location}` : date;
}
