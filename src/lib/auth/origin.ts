import "server-only";
import { ApiError } from "@/lib/http/responses";
import { getAuthConfig } from "./config";

/**
 * CSRF guard for cookie-authenticated and account mutations. Requires a JSON
 * body (cross-site HTML forms cannot send one) and an `Origin` header that
 * matches the app. Together with `SameSite=Lax` cookies this blocks
 * cross-site form posts. Dedicated CSRF tokens are deferred.
 */
export function assertSameOriginJson(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== getAuthConfig().appOrigin) {
    throw new ApiError(403, "ORIGIN_REJECTED", "This request is not allowed.");
  }

  const contentType = request.headers.get("content-type") ?? "";
  const mediaType = contentType.split(";")[0]?.trim().toLowerCase();
  if (mediaType !== "application/json") {
    throw new ApiError(
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Send the request as application/json.",
    );
  }
}

/** Origin check alone, for mutations without a body such as logout. */
export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== getAuthConfig().appOrigin) {
    throw new ApiError(403, "ORIGIN_REJECTED", "This request is not allowed.");
  }
}
