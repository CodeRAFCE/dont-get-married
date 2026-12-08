export type OrganizerRole = "admin" | "manager";

/** What step 1 collects; `titleEdited` stops the title following the names. */
export type WeddingDetails = {
  partnerOne: string;
  partnerTwo: string;
  title: string;
  titleEdited: boolean;
  weddingDate: string;
  timezone: string;
  location: string;
  description: string;
};

/** A pending organizer invitation for the signed-in user's email. */
export type PendingInvitation = {
  id: string;
  coupleLabel: string;
  inviterName: string;
  role: OrganizerRole;
};

/** Invitation status as the onboarding lists show it. */
export type InviteStatus =
  "unsent" | "sending" | "sent" | "failed" | "duplicate" | "awaiting";
