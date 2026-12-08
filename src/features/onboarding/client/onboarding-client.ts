import type { OrganizerRole, PendingInvitation } from "../types";

/**
 * Browser client for the wedding, organizer-invitation and media APIs in
 * docs/API-DESIGN.md §3 and §14. The onboarding screens call only these
 * functions, so the backend can ship its routes without any UI change.
 */

export type OnboardingErrorCode =
  | "ALREADY_WEDDING_MEMBER"
  | "INVITATION_PENDING"
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "SERVER_ERROR"
  | "NETWORK_ERROR";

export type OnboardingError = {
  code: OnboardingErrorCode;
  status?: number;
  fields?: Record<string, string>;
};

export type OnboardingResult<Data> =
  { ok: true; data: Data } | { ok: false; error: OnboardingError };

const REQUEST_TIMEOUT_MS = 15_000;

const STATUS_CODES: Record<number, OnboardingErrorCode> = {
  401: "UNAUTHENTICATED",
  422: "VALIDATION_ERROR",
};

/** 409 means different things per endpoint. */
type RequestOptions = { conflict?: OnboardingErrorCode };

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

async function readJson(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function errorFrom(
  status: number,
  json: unknown,
  options: RequestOptions,
): OnboardingError {
  const error = record(record(json).error);
  const fields = record(error.fields);
  const code =
    status === 409
      ? (options.conflict ?? "SERVER_ERROR")
      : (STATUS_CODES[status] ?? "SERVER_ERROR");
  return {
    code,
    status,
    ...(code === "VALIDATION_ERROR"
      ? { fields: fields as Record<string, string> }
      : {}),
  };
}

async function request<Data>(
  method: "GET" | "POST" | "PATCH",
  path: string,
  body: unknown,
  toData: (data: unknown) => Data,
  options: RequestOptions = {},
): Promise<OnboardingResult<Data>> {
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
    return { ok: false, error: { code: "NETWORK_ERROR" } };
  }
  const json = await readJson(response);
  if (!response.ok) {
    return { ok: false, error: errorFrom(response.status, json, options) };
  }
  return { ok: true, data: toData(record(json).data) };
}

export type WeddingInput = {
  partnerOneName: string;
  partnerTwoName: string;
  title: string;
  weddingDate: string;
  timezone: string;
  location?: string;
  description?: string;
};

/** 409 `ALREADY_WEDDING_MEMBER` when this account already has a wedding. */
export function createWedding(input: WeddingInput) {
  return request(
    "POST",
    "/api/wedding",
    input,
    (data) => ({ id: text(record(data).id) }),
    { conflict: "ALREADY_WEDDING_MEMBER" },
  );
}

/** Admin-only update of the caller's wedding. */
export function updateWedding(
  input: Partial<WeddingInput> & { coverAssetId?: string | null },
) {
  return request("PATCH", "/api/wedding", input, () => undefined);
}

function toInvitation(value: unknown): PendingInvitation | null {
  const item = record(value);
  const wedding = record(item.wedding);
  const invitedBy = record(item.invitedBy);
  const id = text(item.id);
  const coupleLabel = text(wedding.coupleLabel);
  if (!id || !coupleLabel) return null;
  return {
    id,
    coupleLabel,
    inviterName: text(invitedBy.fullName),
    role: item.role === "admin" ? "admin" : "manager",
  };
}

/** Pending, unexpired invitations for the signed-in user's verified email. */
export function listMyInvitations() {
  return request(
    "GET",
    "/api/account/organizer-invitations",
    undefined,
    (data) =>
      (Array.isArray(data) ? data : [])
        .map(toInvitation)
        .filter((item): item is PendingInvitation => item !== null),
  );
}

export type EmailDelivery = "sent" | "failed";

/**
 * Invites an organizer. 409 `INVITATION_PENDING` when this email already has
 * a pending invitation. `emailDelivery` reports whether the email went out;
 * the invitation is saved either way.
 */
export function sendInvitation(input: { email: string; role: OrganizerRole }) {
  return request(
    "POST",
    "/api/organizer-invitations",
    input,
    (data) => ({
      emailDelivery: (record(data).emailDelivery === "failed"
        ? "failed"
        : "sent") as EmailDelivery,
    }),
    { conflict: "INVITATION_PENDING" },
  );
}

type UploadGrant = {
  assetId: string;
  method: string;
  url: string;
  fields: Record<string, string>;
};

function toGrant(data: unknown): UploadGrant | null {
  const first = record(Array.isArray(data) ? data[0] : null);
  const upload = record(first.upload);
  const assetId = text(first.assetId);
  const url = text(upload.url);
  if (!assetId || !url) return null;
  const fields = Object.fromEntries(
    Object.entries(record(upload.fields)).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
  return { assetId, method: text(upload.method) || "POST", url, fields };
}

/** Sends the file straight to storage, reporting progress from 0 to 1. */
function uploadToStorage(
  grant: UploadGrant,
  file: File,
  onProgress: (fraction: number) => void,
  signal: AbortSignal,
) {
  return new Promise<"ok" | "failed" | "aborted">((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open(grant.method, grant.url);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onload = () =>
      resolve(xhr.status >= 200 && xhr.status < 300 ? "ok" : "failed");
    xhr.onerror = () => resolve("failed");
    xhr.onabort = () => resolve("aborted");
    signal.addEventListener("abort", () => xhr.abort(), { once: true });
    const form = new FormData();
    for (const [key, value] of Object.entries(grant.fields)) {
      form.append(key, value);
    }
    form.append("file", file);
    xhr.send(form);
  });
}

export type CoverUploadOutcome = "uploaded" | "failed" | "cancelled";

/**
 * Uploads the wedding cover as is (no conversion): request an upload grant,
 * send the bytes to storage, confirm the upload, then attach it to the
 * wedding. `onProgress` receives whole percentages.
 */
export async function uploadWeddingCover(
  file: File,
  onProgress: (percent: number) => void,
  signal: AbortSignal,
): Promise<CoverUploadOutcome> {
  const grantResult = await request(
    "POST",
    "/api/media/uploads",
    {
      purpose: "weddingCover",
      files: [
        {
          clientFileId: "cover",
          originalName: file.name,
          contentType: file.type,
          sizeBytes: file.size,
        },
      ],
    },
    toGrant,
  );
  if (signal.aborted) return "cancelled";
  if (!grantResult.ok || !grantResult.data) return "failed";
  const grant = grantResult.data;

  const sent = await uploadToStorage(
    grant,
    file,
    (fraction) => onProgress(Math.round(fraction * 90)),
    signal,
  );
  if (sent === "aborted" || signal.aborted) return "cancelled";
  if (sent === "failed") return "failed";

  const path = `/api/media/uploads/${encodeURIComponent(grant.assetId)}/complete`;
  const completed = await request("POST", path, {}, () => undefined);
  if (signal.aborted) return "cancelled";
  if (!completed.ok) return "failed";
  onProgress(95);

  const attached = await updateWedding({ coverAssetId: grant.assetId });
  if (!attached.ok) return "failed";
  onProgress(100);
  return "uploaded";
}

/** Detaches the cover; the workspace falls back to the arch artwork. */
export function removeWeddingCover() {
  return updateWedding({ coverAssetId: null });
}
