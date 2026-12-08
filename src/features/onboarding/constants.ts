/** Wizard steps in order. Step 1 is the only required one. */
export const STEPS = [1, 2, 3, 4] as const;
export type StepNumber = (typeof STEPS)[number];

/** Query parameter that keeps the current step across reloads. */
export const STEP_PARAM = "step";

/** Wedding cover: stored as uploaded, no conversion. */
export const COVER_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const COVER_ACCEPT = COVER_TYPES.join(",");
export const COVER_MAX_BYTES = 10 * 1024 * 1024;

export const DESCRIPTION_MAX = 280;

/** The main wedding date may be at most this many years ahead. */
export const WEDDING_DATE_MAX_YEARS = 5;

export const DEFAULT_TIMEZONE = "Asia/Kolkata";
export const TIMEZONES = [
  { value: "Asia/Kolkata", label: "India · IST (UTC+5:30)" },
  { value: "Asia/Dubai", label: "UAE · GST (UTC+4)" },
  { value: "Asia/Singapore", label: "Singapore · SGT (UTC+8)" },
  { value: "Europe/London", label: "United Kingdom · UK time" },
  { value: "America/New_York", label: "US Eastern · ET" },
  { value: "Australia/Sydney", label: "Sydney · AET" },
] as const;

/** Element ids; error ids derive from these with `errorIdFor`. */
export const FIELD_IDS = {
  partnerOne: "partner-one",
  partnerTwo: "partner-two",
  title: "wedding-title",
  titleHelp: "wedding-title-help",
  weddingDate: "wedding-date",
  weddingDateHelp: "wedding-date-help",
  timezone: "timezone",
  location: "location",
  description: "description",
  descriptionCount: "description-count",
  coverFile: "cover-file",
  coverReplace: "cover-file-replace",
  coverError: "cover-error",
  partnerEmail: "partner-email",
  familyEmail: "family-email",
} as const;
