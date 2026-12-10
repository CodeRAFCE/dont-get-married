import type { OrganizerRole } from "@/features/wedding/constants";
import { ROUTES } from "@/lib/routes";
import type {
  Invitation,
  InvitationRef,
  Unavailable,
  UnavailableReason,
} from "../types";

/**
 * Browser client for the organizer-invitation APIs in docs/API-DESIGN.md §3.
 * Only the list exists today. Preview and accept follow the proposed shapes
 * below until those routes ship, so the screens need no change then:
 *
 * - `POST /api/organizer-invitations/preview` with `{ token }` or
 *   `{ inviteId }` → `{ data: { invitation, eligibility } }`, where
 *   `eligibility` is `canAccept`, `alreadyJoined` or `mustDepart`.
 * - `POST /api/organizer-invitations/accept` with the same reference and
 *   `accept: true` → `{ data: { membership: { role }, nextPath } }`.
 * - An unusable invitation answers with one of the `UNAVAILABLE_CODES`.
 */

export type ClientFailure =
  "unauthenticated" | "alreadyMember" | "network" | "server";

export type ClientResult<Data> =
  | { ok: true; data: Data }
  | { ok: false; failure: ClientFailure }
  | { ok: false; failure: "unavailable"; unavailable: Unavailable };

const REQUEST_TIMEOUT_MS = 15_000;

const UNAVAILABLE_CODES: Record<string, UnavailableReason> = {
  INVITATION_EXPIRED: "expired",
  INVITATION_REVOKED: "revoked",
  INVITATION_EMAIL_MISMATCH: "wrongEmail",
  INVITATION_NOT_FOUND: "invalid",
  ALREADY_JOINED: "alreadyJoined",
};

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

function optionalText(value: unknown) {
  return text(value) || undefined;
}

function role(value: unknown): OrganizerRole {
  return value === "admin" ? "admin" : "manager";
}

/** One invitation from the list or preview API, or null if it is unusable. */
function toInvitation(value: unknown): Invitation | null {
  const item = record(value);
  const wedding = record(item.wedding);
  const id = text(item.id);
  const coupleLabel = text(wedding.coupleLabel);
  if (!id || !coupleLabel) return null;
  return {
    id,
    coupleLabel,
    inviterName: text(record(item.invitedBy).fullName),
    role: role(item.role),
    weddingDate: optionalText(wedding.weddingDate),
    location: optionalText(wedding.location),
    sentAt: optionalText(item.createdAt),
  };
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function request<Data>(
  method: "GET" | "POST",
  path: string,
  body: unknown,
  toData: (data: unknown) => Data,
): Promise<ClientResult<Data>> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: {
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return { ok: false, failure: "network" };
  }
  const json = record(await readJson(response));
  if (response.ok) return { ok: true, data: toData(json.data) };

  const error = record(json.error);
  const reason = UNAVAILABLE_CODES[text(error.code)];
  if (reason) {
    const details = record(error.details);
    return {
      ok: false,
      failure: "unavailable",
      unavailable: {
        reason,
        invitedEmailHint: optionalText(details.invitedEmailHint),
        coupleLabel: optionalText(details.coupleLabel),
      },
    };
  }
  if (response.status === 401) return { ok: false, failure: "unauthenticated" };
  if (text(error.code) === "ALREADY_WEDDING_MEMBER") {
    return { ok: false, failure: "alreadyMember" };
  }
  return { ok: false, failure: "server" };
}

/** Pending, unexpired invitations for the signed-in account's email. */
export function listInvitations() {
  return request(
    "GET",
    "/api/account/organizer-invitations",
    undefined,
    (data) =>
      (Array.isArray(data) ? data : [])
        .map(toInvitation)
        .filter((item): item is Invitation => item !== null),
  );
}

export type Preview =
  | { eligibility: "canAccept" | "mustDepart"; invitation: Invitation }
  | { eligibility: "alreadyJoined"; coupleLabel: string };

/** Checks an invitation for this account before showing it. */
export async function previewInvitation(
  ref: InvitationRef,
): Promise<ClientResult<Preview>> {
  const result = await request(
    "POST",
    "/api/organizer-invitations/preview",
    ref,
    (data) => {
      const item = record(data);
      return {
        eligibility: text(item.eligibility),
        invitation: toInvitation(item.invitation),
      };
    },
  );
  if (!result.ok) return result;
  const { eligibility, invitation } = result.data;
  if (!invitation) return { ok: false, failure: "server" };
  if (eligibility === "alreadyJoined") {
    return {
      ok: true,
      data: { eligibility, coupleLabel: invitation.coupleLabel },
    };
  }
  return {
    ok: true,
    data: {
      eligibility: eligibility === "mustDepart" ? "mustDepart" : "canAccept",
      invitation,
    },
  };
}

export type Accepted = { role: OrganizerRole; nextPath: string };

/** Joins the wedding; the server rechecks everything the preview showed. */
export function acceptInvitation(ref: InvitationRef) {
  return request(
    "POST",
    "/api/organizer-invitations/accept",
    { ...ref, accept: true },
    (data): Accepted => {
      const item = record(data);
      return {
        role: role(record(item.membership).role),
        nextPath: text(item.nextPath) || ROUTES.dashboard,
      };
    },
  );
}
