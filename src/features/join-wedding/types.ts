import type { OrganizerRole } from "@/features/wedding/constants";
import type { JOIN_ENTRIES } from "./constants";

/** Where the page was opened from; decides the back link and some copy. */
export type JoinEntry = (typeof JOIN_ENTRIES)[number];

/** A pending organizer invitation for the signed-in account's email. */
export type Invitation = {
  id: string;
  coupleLabel: string;
  inviterName: string;
  role: OrganizerRole;
  /**
   * `YYYY-MM-DD`, the wedding's place and when it was sent. The list API
   * leaves these out today (API-DESIGN §3.1), so each is shown only when sent.
   */
  weddingDate?: string;
  location?: string;
  sentAt?: string;
};

/** The wedding the account already belongs to, read on the server. */
export type CurrentMembership = {
  coupleLabel: string;
  /** `YYYY-MM-DD` */
  weddingDate: string;
  location: string | null;
  role: OrganizerRole;
};

/** How the preview and accept APIs find an invitation. */
export type InvitationRef = { inviteId: string } | { token: string };

/** Why an invitation can't be accepted. */
export type UnavailableReason =
  "expired" | "revoked" | "wrongEmail" | "alreadyJoined" | "invalid";

export type Unavailable = {
  reason: UnavailableReason;
  /** Masked address the invitation went to, such as `r•••a@gmail.com`. */
  invitedEmailHint?: string;
  /** Couple's label, sent only for a wedding the account already joined. */
  coupleLabel?: string;
};
