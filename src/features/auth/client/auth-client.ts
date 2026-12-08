import { safeNextPath } from "../format";
import type { GoogleIntent } from "../copy";
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
} from "../validation";

/**
 * Browser client for the account API in docs/API-DESIGN.md §2. The screens
 * call only these functions, so the backend can ship its routes without any
 * UI change. Until a route exists its 404 is reported as a server error.
 */

export type AuthErrorCode =
  | "INVALID_CREDENTIALS"
  | "EMAIL_NOT_VERIFIED"
  | "ACCOUNT_CONFLICT"
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "TOKEN_EXPIRED"
  | "TOKEN_INVALID"
  | "UNAUTHENTICATED"
  | "SERVER_ERROR"
  | "NETWORK_ERROR";

export type AuthError = {
  code: AuthErrorCode;
  /** HTTP status, when the server answered. */
  status?: number;
  /** Field messages from a 422 response, keyed by request field name. */
  fields?: Record<string, string>;
  /** Seconds until a rate-limited request may be repeated (429 only). */
  retryAfterSeconds?: number;
  /** Masked address of the account behind an expired email link (410). */
  maskedEmail?: string;
};

export type AuthResult<Data> =
  { ok: true; data: Data } | { ok: false; error: AuthError };

const KNOWN_CODES = new Set<string>([
  "INVALID_CREDENTIALS",
  "EMAIL_NOT_VERIFIED",
  "ACCOUNT_CONFLICT",
  "VALIDATION_ERROR",
  "RATE_LIMITED",
  "TOKEN_EXPIRED",
  "TOKEN_INVALID",
  "UNAUTHENTICATED",
]);

const STATUS_CODES: Record<number, AuthErrorCode> = {
  401: "INVALID_CREDENTIALS",
  403: "EMAIL_NOT_VERIFIED",
  409: "ACCOUNT_CONFLICT",
  410: "TOKEN_EXPIRED",
  422: "VALIDATION_ERROR",
  429: "RATE_LIMITED",
};

const REQUEST_TIMEOUT_MS = 15_000;

type RequestOptions = {
  /** What a 404 means for this endpoint; otherwise it is a server error. */
  notFound?: AuthErrorCode;
};

type ErrorBody = {
  error?: { code?: unknown; fields?: unknown; details?: unknown };
};

function retryAfterFrom(response: Response) {
  const seconds = Number(response.headers.get("Retry-After"));
  return Number.isInteger(seconds) && seconds > 0 ? seconds : undefined;
}

function errorFrom(
  status: number,
  body: ErrorBody | null,
  options: RequestOptions,
): AuthError {
  const serverCode = body?.error?.code;
  const fields = body?.error?.fields;
  const details = body?.error?.details;
  const maskedEmail =
    details && typeof details === "object" && "maskedEmail" in details
      ? (details as { maskedEmail: unknown }).maskedEmail
      : undefined;
  const code =
    typeof serverCode === "string" && KNOWN_CODES.has(serverCode)
      ? (serverCode as AuthErrorCode)
      : status === 404
        ? (options.notFound ?? "SERVER_ERROR")
        : (STATUS_CODES[status] ?? "SERVER_ERROR");
  return {
    code,
    status,
    fields:
      code === "VALIDATION_ERROR" && fields && typeof fields === "object"
        ? (fields as Record<string, string>)
        : undefined,
    ...(typeof maskedEmail === "string" ? { maskedEmail } : {}),
  };
}

async function readJson(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function request<Data>(
  path: string,
  body: unknown,
  toData: (json: unknown) => Data,
  options: RequestOptions = {},
): Promise<AuthResult<Data>> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...(body === undefined
        ? { method: "GET", headers: { Accept: "application/json" } }
        : {
            method: "POST",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
          }),
      credentials: "same-origin",
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return { ok: false, error: { code: "NETWORK_ERROR" } };
  }

  const json = await readJson(response);
  if (!response.ok) {
    return {
      ok: false,
      error: {
        ...errorFrom(response.status, json as ErrorBody | null, options),
        ...(response.status === 429
          ? { retryAfterSeconds: retryAfterFrom(response) }
          : {}),
      },
    };
  }
  return { ok: true, data: toData(json) };
}

function post<Data>(
  path: string,
  body: unknown,
  toData: (json: unknown) => Data,
  options?: RequestOptions,
) {
  return request(path, body, toData, options);
}

function get<Data>(
  path: string,
  toData: (json: unknown) => Data,
  options?: RequestOptions,
) {
  return request(path, undefined, toData, options);
}

function dataField(json: unknown, key: string): unknown {
  if (json && typeof json === "object" && "data" in json) {
    const data = (json as { data: unknown }).data;
    if (data && typeof data === "object" && key in data) {
      return (data as Record<string, unknown>)[key];
    }
  }
  return undefined;
}

const noData = () => undefined;

export function login(input: LoginInput) {
  return post("/api/auth/login", input, (json) => ({
    nextPath: safeNextPath(dataField(json, "nextPath")),
  }));
}

/** `skipped` means verification is off and the account can log in now. */
export type VerificationEmailStatus = "sent" | "failed" | "skipped";

export function register(input: RegisterInput) {
  return post("/api/auth/register", input, (json) => {
    const status = dataField(json, "verificationEmail");
    return {
      verificationEmail: (status === "skipped" || status === "failed"
        ? status
        : "sent") as VerificationEmailStatus,
    };
  });
}

/** Ends this device's login. Always succeeds on the server (204). */
export function logout() {
  return post("/api/auth/logout", {}, noData);
}

/**
 * Sends a fresh verification link, either to an email address or to the
 * account behind an expired link (`token`), so the user need not type it.
 */
export function resendVerification(
  input: ForgotPasswordInput | { token: string },
) {
  return post("/api/auth/resend-verification", input, noData);
}

/** Resends to the account this browser just signed up or tried to log in with. */
export function resendPendingVerification() {
  return post("/api/auth/resend-verification", {}, noData);
}

function stringField(json: unknown, key: string) {
  const value = dataField(json, key);
  return typeof value === "string" ? value : "";
}

export type VerifyEmailStatus = "verified" | "alreadyVerified";

/**
 * Uses up a verification link. The page calls this from script after it
 * opens, so an email scanner that only fetches the link cannot use it up.
 */
export function verifyEmail(input: { token: string }) {
  return post(
    "/api/auth/verify-email",
    input,
    (json) => ({
      status: (dataField(json, "status") === "alreadyVerified"
        ? "alreadyVerified"
        : "verified") as VerifyEmailStatus,
      maskedEmail: stringField(json, "maskedEmail"),
    }),
    { notFound: "TOKEN_INVALID" },
  );
}

/**
 * Whether the account that just signed up (or was refused login while
 * unverified) has confirmed its email. 401 `UNAUTHENTICATED` when this
 * browser has no account waiting.
 */
export function verificationStatus() {
  return get("/api/auth/verification-status", (json) => ({
    verified: dataField(json, "verified") === true,
    maskedEmail: stringField(json, "maskedEmail"),
  }));
}

/** 202: the same acknowledgement whether or not the account exists. */
export function requestPasswordReset(input: ForgotPasswordInput) {
  return post("/api/auth/forgot-password", input, noData);
}

/**
 * Checks a reset link without using it up. Proposed addition to
 * API-DESIGN.md; opening a link must never consume it (email scanners).
 */
export function checkResetToken(input: { token: string }) {
  return post(
    "/api/auth/reset-password/check",
    input,
    (json) => {
      const email = dataField(json, "email");
      return { email: typeof email === "string" ? email : "" };
    },
    { notFound: "TOKEN_INVALID" },
  );
}

/** Uses up the link and signs out other sessions on success. */
export function resetPassword(input: { token: string; password: string }) {
  return post("/api/auth/reset-password", input, noData, {
    notFound: "TOKEN_INVALID",
  });
}

/**
 * Where Google sign-in starts: in a popup, or as a full-page navigation when
 * popups are blocked. `next` is a same-site page to open afterwards.
 */
export function googleStartUrl(
  intent: GoogleIntent,
  mode: "popup" | "redirect",
  next?: string | null,
) {
  const params = new URLSearchParams({ intent, mode });
  if (next) params.set("next", next);
  return `/api/auth/google/start?${params}`;
}
