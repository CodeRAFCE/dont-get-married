import { defaultWeddingTitle } from "@/features/wedding/title";
import { addYears, daysBetween } from "@/lib/dates";
import {
  COVER_MAX_BYTES,
  COVER_TYPES,
  DESCRIPTION_MAX,
  LOCATION_MAX_LENGTH,
  NAME_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  WEDDING_DATE_MAX_YEARS,
} from "./constants";
import { COVER_ERRORS, DETAILS_ERRORS, EMAIL_ERRORS } from "./copy";
import type { WeddingDetails } from "./types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** "Ananya & Kabir’s Wedding", once both names are filled in. */
export const suggestTitle = defaultWeddingTitle;

/** The title shown and saved: the user's own, or the suggestion. */
export function effectiveTitle(details: WeddingDetails) {
  return details.titleEdited
    ? details.title
    : suggestTitle(details.partnerOne, details.partnerTwo);
}

/** "3.2 MB" */
export function formatMegabytes(bytes: number) {
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

/** "3.2 MB", or "640 KB" below 1 MB so small photos don't read "0.0 MB". */
export function formatFileSize(bytes: number) {
  if (bytes >= 1048576) return formatMegabytes(bytes);
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export type DetailsField =
  | "partnerOne"
  | "partnerTwo"
  | "title"
  | "weddingDate"
  | "location"
  | "description";

export type DetailsErrors = Partial<Record<DetailsField, string>>;

/** Same limits as the wedding API, so the form catches them first. */
const DETAILS_LIMITS = {
  partnerOne: NAME_MAX_LENGTH,
  partnerTwo: NAME_MAX_LENGTH,
  location: LOCATION_MAX_LENGTH,
  description: DESCRIPTION_MAX,
} as const;

/** Wedding API field names, mapped to the form's own. */
export const DETAILS_API_FIELDS: Record<string, DetailsField> = {
  partnerOneName: "partnerOne",
  partnerTwoName: "partnerTwo",
  title: "title",
  weddingDate: "weddingDate",
  location: "location",
  description: "description",
};

/**
 * Step 1 rules: both names, a date from today up to five years ahead, and
 * every text field within the wedding API's limits.
 */
export function validateDetails(
  details: WeddingDetails,
  today: string,
): DetailsErrors {
  const errors: DetailsErrors = {};
  for (const [field, max] of Object.entries(DETAILS_LIMITS)) {
    if (details[field as keyof typeof DETAILS_LIMITS].trim().length > max) {
      errors[field as DetailsField] = DETAILS_ERRORS.tooLong(max);
    }
  }
  if (details.titleEdited && details.title.trim().length > TITLE_MAX_LENGTH) {
    errors.title = DETAILS_ERRORS.tooLong(TITLE_MAX_LENGTH);
  }
  if (!details.partnerOne.trim()) errors.partnerOne = DETAILS_ERRORS.partnerOne;
  if (!details.partnerTwo.trim()) errors.partnerTwo = DETAILS_ERRORS.partnerTwo;
  if (!details.weddingDate) errors.weddingDate = DETAILS_ERRORS.dateMissing;
  else if (details.weddingDate < today) {
    errors.weddingDate = DETAILS_ERRORS.datePast;
  } else if (details.weddingDate > addYears(today, WEDDING_DATE_MAX_YEARS)) {
    errors.weddingDate = DETAILS_ERRORS.dateTooFar;
  }
  return errors;
}

/** Days until the wedding, or `null` without a usable date. */
export function daysUntilWedding(weddingDate: string, today: string) {
  if (!weddingDate || weddingDate < today) return null;
  return daysBetween(today, weddingDate);
}

function sameEmail(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function validatePartnerEmail(email: string, ownEmail: string) {
  if (!email.trim()) return EMAIL_ERRORS.partnerEmpty;
  if (!EMAIL_PATTERN.test(email.trim())) return EMAIL_ERRORS.invalid;
  if (sameEmail(email, ownEmail)) return EMAIL_ERRORS.partnerOwn;
  return null;
}

export function validateFamilyEmail(
  email: string,
  context: { ownEmail: string; partnerEmail: string | null; listed: string[] },
) {
  if (!email.trim()) return EMAIL_ERRORS.familyEmpty;
  if (!EMAIL_PATTERN.test(email.trim())) return EMAIL_ERRORS.invalid;
  if (sameEmail(email, context.ownEmail)) return EMAIL_ERRORS.familyOwn;
  if (context.partnerEmail && sameEmail(email, context.partnerEmail)) {
    return EMAIL_ERRORS.familyPartner;
  }
  if (context.listed.some((listed) => sameEmail(listed, email))) {
    return EMAIL_ERRORS.familyDuplicate;
  }
  return null;
}

/** JPG, PNG or WebP up to 10 MB; anything else gets the design's message. */
export function validateCoverFile(file: { type: string; size: number }) {
  if (!(COVER_TYPES as readonly string[]).includes(file.type)) {
    return COVER_ERRORS.type;
  }
  if (file.size > COVER_MAX_BYTES) {
    return COVER_ERRORS.size(formatMegabytes(file.size));
  }
  return null;
}
