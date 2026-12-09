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

/** Where an admin who already has a wedding picks the wizard back up. */
export type OnboardingResume = {
  /** Step 2 to 4: the wedding exists, so step 1 is behind them. */
  step: 2 | 3 | 4;
  details: WeddingDetails;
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
