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
  error?: { code?: unknown; fields?: unknown };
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

async function post<Data>(
  path: string,
  body: unknown,
  toData: (json: unknown) => Data,
  options: RequestOptions = {},
): Promise<AuthResult<Data>> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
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

export function resendVerification(input: ForgotPasswordInput) {
  return post("/api/auth/resend-verification", input, noData);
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

/** Full-page navigation target that starts the Google OAuth flow. */
export function googleStartUrl(intent: GoogleIntent) {
  return `/api/auth/google/start?${new URLSearchParams({ intent })}`;
}
