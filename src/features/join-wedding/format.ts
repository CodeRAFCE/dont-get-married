import { INVITE_TOKEN_PARAM } from "@/features/wedding/constants";
import { formatLongDate, formatShortDate } from "@/lib/dates";
import { ROUTES } from "@/lib/routes";
import { ENTRY_PARAM, INVITE_ID_PARAM, JOIN_ENTRIES } from "./constants";
import { BACK, currentRoleText } from "./copy";
import type { CurrentMembership, InvitationRef, JoinEntry } from "./types";

const DAY_MS = 86_400_000;

/** `?entry=` as a known entry, defaulting to onboarding. */
export function parseEntry(value: unknown): JoinEntry {
  return JOIN_ENTRIES.find((entry) => entry === value) ?? "onboarding";
}

/** The invitation named in the URL: the email token wins over an inbox id. */
export function parseInvitationRef(params: {
  token?: unknown;
  invite?: unknown;
}): InvitationRef | null {
  if (typeof params.token === "string" && params.token) {
    return { token: params.token };
  }
  if (typeof params.invite === "string" && params.invite) {
    return { inviteId: params.invite };
  }
  return null;
}

/** This page's path with its query, for returning after login. */
export function joinWeddingPath(entry: JoinEntry, ref: InvitationRef | null) {
  const params = new URLSearchParams();
  if (entry !== "onboarding") params.set(ENTRY_PARAM, entry);
  if (ref && "token" in ref) params.set(INVITE_TOKEN_PARAM, ref.token);
  if (ref && "inviteId" in ref) params.set(INVITE_ID_PARAM, ref.inviteId);
  const query = params.toString();
  return query ? `${ROUTES.joinWedding}?${query}` : ROUTES.joinWedding;
}

/**
 * Where "Back" and "Not now" lead: account settings when opened from there by
 * a member, the dashboard for any other member, and wedding setup otherwise.
 */
export function backTarget(entry: JoinEntry, hasMembership: boolean) {
  if (!hasMembership) return { label: BACK.setup, href: ROUTES.onboarding };
  if (entry === "settings") {
    return { label: BACK.settings, href: ROUTES.accountSettings };
  }
  return { label: BACK.dashboard, href: ROUTES.dashboard };
}

export function firstName(fullName: string) {
  return fullName.trim().split(/\s+/)[0] ?? "";
}

/** "Sunday, 14 February 2027 · Udaipur", skipping whatever is missing. */
export function invitationDateLine(weddingDate?: string, location?: string) {
  return [weddingDate && formatLongDate(weddingDate), location]
    .filter(Boolean)
    .join(" · ");
}

/** "sent today", "sent yesterday", "sent 3 days ago" */
export function sentText(sentAt: string, now = new Date()) {
  const sent = new Date(sentAt);
  if (Number.isNaN(sent.getTime())) return "";
  const startOf = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((startOf(now) - startOf(sent)) / DAY_MS);
  if (days <= 0) return "sent today";
  if (days === 1) return "sent yesterday";
  return `sent ${days} days ago`;
}

/** "6 Mar 2027 · Jaipur · You're an admin" */
export function membershipLine(membership: CurrentMembership) {
  return [
    formatShortDate(membership.weddingDate),
    membership.location,
    currentRoleText(membership.role),
  ]
    .filter(Boolean)
    .join(" · ");
}
