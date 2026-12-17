import { z } from "zod";
import { emailField } from "@/features/auth/validation";
import { isIsoDate } from "@/lib/dates";
import {
  DESCRIPTION_MAX_LENGTH,
  INVITATION_LIST_DEFAULT_LIMIT,
  INVITATION_LIST_MAX_LIMIT,
  LOCATION_MAX_LENGTH,
  NAME_MAX_LENGTH,
  ORGANIZER_ROLES,
  TITLE_MAX_LENGTH,
} from "./constants";

/** Request rules for the wedding and organizer-invitation routes. */

const MESSAGES = {
  partnerOne: "Enter the first partner’s name.",
  partnerTwo: "Enter the second partner’s name.",
  dateInvalid: "Choose the main wedding date.",
  timezoneInvalid: "Choose a valid time zone.",
  role: "Choose admin or manager.",
  coverUnavailable: "Cover photos aren’t available yet.",
  confirmRequired: "Please confirm you want to accept this invitation.",
  confirmLeave: "Please confirm you want to leave this wedding.",
  confirmRemove: "Please confirm you want to remove this wedding.",
  membershipId: "Reload the page and try again.",
  revision: "Review what will be removed, then try again.",
} as const;

const tooLong = (max: number) => ({ error: `Use ${max} characters or fewer.` });

function nameField(emptyMessage: string) {
  return z
    .string()
    .trim()
    .min(1, { error: emptyMessage })
    .max(NAME_MAX_LENGTH, tooLong(NAME_MAX_LENGTH));
}

function isTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const dateField = z
  .string({ error: MESSAGES.dateInvalid })
  .refine(isIsoDate, { error: MESSAGES.dateInvalid });

const timezoneField = z
  .string()
  .refine(isTimeZone, { error: MESSAGES.timezoneInvalid });

const titleField = z
  .string()
  .trim()
  .max(TITLE_MAX_LENGTH, tooLong(TITLE_MAX_LENGTH));
const locationField = z
  .string()
  .trim()
  .max(LOCATION_MAX_LENGTH, tooLong(LOCATION_MAX_LENGTH));
const descriptionField = z
  .string()
  .trim()
  .max(DESCRIPTION_MAX_LENGTH, tooLong(DESCRIPTION_MAX_LENGTH));

/**
 * `POST /api/wedding`. A blank title falls back to the couple's names. The
 * date range is checked in the service, where the time zone is known.
 */
export const createWeddingSchema = z.strictObject({
  partnerOneName: nameField(MESSAGES.partnerOne),
  partnerTwoName: nameField(MESSAGES.partnerTwo),
  title: titleField.optional(),
  weddingDate: dateField,
  timezone: timezoneField.optional(),
  location: locationField.optional(),
  description: descriptionField.optional(),
});

/** `PATCH /api/wedding`: only supplied fields change; `null` clears an optional one. */
export const updateWeddingSchema = z.strictObject({
  partnerOneName: nameField(MESSAGES.partnerOne).optional(),
  partnerTwoName: nameField(MESSAGES.partnerTwo).optional(),
  title: titleField.optional(),
  weddingDate: dateField.optional(),
  timezone: timezoneField.optional(),
  location: locationField.nullable().optional(),
  description: descriptionField.nullable().optional(),
  // Covers need the media upload API, which is not built yet.
  coverAssetId: z.never({ error: MESSAGES.coverUnavailable }).optional(),
});

/** `POST /api/organizer-invitations` */
export const sendInvitationSchema = z.strictObject({
  email: emailField,
  role: z.enum(ORGANIZER_ROLES, { error: MESSAGES.role }),
});

/** `GET /api/account/organizer-invitations` */
export const listInvitationsQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(INVITATION_LIST_MAX_LIMIT)
    .default(INVITATION_LIST_DEFAULT_LIMIT),
  cursor: z.string().min(1).max(200).optional(),
});

/** `POST /api/organizer-invitations/preview` */
const previewByToken = z.strictObject({
  token: z.string().min(1).max(200),
});
const previewById = z.strictObject({
  inviteId: z.string().min(1).max(200),
});
export const previewInvitationSchema = z.union([previewByToken, previewById]);

/** `POST /api/organizer-invitations/accept` */
const acceptByToken = z.strictObject({
  token: z.string().min(1).max(200),
  confirm: z.literal(true, { error: MESSAGES.confirmRequired }),
});
const acceptById = z.strictObject({
  inviteId: z.string().min(1).max(200),
  confirm: z.literal(true, { error: MESSAGES.confirmRequired }),
});
export const acceptInvitationSchema = z.union([acceptByToken, acceptById]);

/** `POST /api/wedding/leave` */
export const leaveWeddingSchema = z.strictObject({
  confirm: z.literal(true, { error: MESSAGES.confirmLeave }),
  membershipId: z
    .string({ error: MESSAGES.membershipId })
    .regex(/^[a-f0-9]{24}$/i, { error: MESSAGES.membershipId }),
});

/** `POST /api/wedding/archive`: `revision` comes from the removal impact. */
export const archiveWeddingSchema = z.strictObject({
  confirm: z.literal(true, { error: MESSAGES.confirmRemove }),
  revision: z
    .string({ error: MESSAGES.revision })
    .min(1, { error: MESSAGES.revision })
    .max(200, { error: MESSAGES.revision }),
});

export type CreateWeddingInput = z.infer<typeof createWeddingSchema>;
export type UpdateWeddingInput = z.infer<typeof updateWeddingSchema>;
export type SendInvitationInput = z.infer<typeof sendInvitationSchema>;
export type PreviewInvitationInput = z.infer<typeof previewInvitationSchema>;
export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>;
export type LeaveWeddingInput = z.infer<typeof leaveWeddingSchema>;
export type ArchiveWeddingInput = z.infer<typeof archiveWeddingSchema>;
