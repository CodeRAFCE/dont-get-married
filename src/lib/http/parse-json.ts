import "server-only";
import type { z } from "zod";
import { ApiError, type FieldMessages } from "./responses";

/** Generous ceiling for small JSON forms; larger bodies are rejected unread. */
const MAX_BODY_BYTES = 16 * 1024;

/**
 * Reads a JSON body and validates it with a Zod schema. Malformed JSON is a
 * 400; values that break the schema are a 422 with the first message per field.
 */
export async function parseJsonBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
): Promise<z.output<Schema>> {
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_BODY_BYTES) {
    throw new ApiError(413, "PAYLOAD_TOO_LARGE", "The request is too large.");
  }

  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) {
    throw new ApiError(413, "PAYLOAD_TOO_LARGE", "The request is too large.");
  }

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new ApiError(
      400,
      "INVALID_JSON",
      "The request body is not valid JSON.",
    );
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(
      400,
      "INVALID_JSON",
      "The request body must be a JSON object.",
    );
  }

  const result = schema.safeParse(body);
  if (result.success) return result.data;

  const fields: FieldMessages = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !(field in fields)) {
      fields[field] = issue.message;
    }
  }
  throw new ApiError(
    422,
    "VALIDATION_ERROR",
    "Please check the highlighted fields.",
    {
      fields,
    },
  );
}
