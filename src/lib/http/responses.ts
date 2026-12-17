import "server-only";
import { NextResponse } from "next/server";

/** Private API responses must never be stored by browsers or shared caches. */
export const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export type FieldMessages = Record<string, string>;

/**
 * An expected failure with a stable code from docs/API-DESIGN.md §1.2.
 * Route handlers throw it; `handleRoute` turns it into a response.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly options: {
      fields?: FieldMessages;
      retryAfterSeconds?: number;
      /** Safe extra facts for the screen, such as a masked email. */
      details?: Record<string, unknown>;
    } = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function jsonData(data: unknown, status = 200) {
  return NextResponse.json({ data }, { status, headers: NO_STORE_HEADERS });
}

/** A list response: `data` plus the paging facts from docs/API-DESIGN.md §1.2. */
export function jsonPage(
  data: unknown[],
  meta: { limit: number; nextCursor: string | null; hasMore: boolean },
) {
  return NextResponse.json({ data, meta }, { headers: NO_STORE_HEADERS });
}

/** `422 VALIDATION_ERROR` for a rule that needs data the schema cannot see. */
export function validationError(fields: FieldMessages) {
  return new ApiError(
    422,
    "VALIDATION_ERROR",
    "Please check the highlighted fields.",
    { fields },
  );
}

export function noContent() {
  return new NextResponse(null, { status: 204, headers: NO_STORE_HEADERS });
}

export function errorResponse(error: ApiError) {
  const { fields, retryAfterSeconds, details } = error.options;
  const headers: Record<string, string> = { ...NO_STORE_HEADERS };
  if (retryAfterSeconds !== undefined) {
    headers["Retry-After"] = String(retryAfterSeconds);
  }
  return NextResponse.json(
    {
      error: {
        code: error.code,
        message: error.message,
        ...(fields ? { fields } : {}),
        ...(details ? { details } : {}),
      },
    },
    { status: error.status, headers },
  );
}

/**
 * Runs a route body and maps failures to the API error shape. Unexpected
 * errors are logged by name only, never with request data or secrets.
 */
export async function handleRoute(
  run: () => Promise<NextResponse>,
): Promise<NextResponse> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof ApiError) return errorResponse(error);
    console.error(
      "Unhandled API error:",
      error instanceof Error ? error.name : "unknown",
    );
    return errorResponse(
      new ApiError(
        500,
        "SERVER_ERROR",
        "Something went wrong. Please try again.",
      ),
    );
  }
}
