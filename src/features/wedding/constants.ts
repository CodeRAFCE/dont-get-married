export const ORGANIZER_ROLES = ["admin", "manager"] as const;
export type OrganizerRole = (typeof ORGANIZER_ROLES)[number];

export const WEDDING_STATUSES = ["active", "archived"] as const;

export const INVITE_STATUSES = [
  "pending",
  "accepted",
  "revoked",
  "expired",
] as const;
export type InviteStatus = (typeof INVITE_STATUSES)[number];

/** An organizer invitation stops working this long after it is issued. */
export const INVITE_LIFETIME_DAYS = 7;

/** Query parameter that carries the invitation token in the email link. */
export const INVITE_TOKEN_PARAM = "token";

export const NAME_MAX_LENGTH = 80;
export const TITLE_MAX_LENGTH = 120;
export const LOCATION_MAX_LENGTH = 120;
export const DESCRIPTION_MAX_LENGTH = 280;

/** The main wedding date may be at most this many years ahead. */
export const WEDDING_DATE_MAX_YEARS = 5;

export const DEFAULT_TIMEZONE = "Asia/Kolkata";

export const INVITATION_LIST_DEFAULT_LIMIT = 25;
export const INVITATION_LIST_MAX_LIMIT = 100;

/** Enable once recipients can preview and accept at /join-wedding. */
export const ORGANIZER_INVITATIONS_AVAILABLE = false;

/** Enable once `/api/media/uploads` exists and the wedding API accepts a cover. */
export const COVER_UPLOADS_AVAILABLE = false;
