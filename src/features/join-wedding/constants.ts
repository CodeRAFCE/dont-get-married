/** `?invite=<id>`: an invitation picked from onboarding's Join hint. */
export const INVITE_ID_PARAM = "invite";

/** `?entry=`: where the page was opened from. */
export const ENTRY_PARAM = "entry";

export const JOIN_ENTRIES = [
  "onboarding",
  "email",
  "settings",
  "departed",
] as const;

/** How long a toast and the "Copied" label stay visible. */
export const TOAST_MS = 2600;
export const COPIED_MS = 2600;
