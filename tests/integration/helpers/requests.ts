import { NextRequest } from "next/server";
import { APP_ORIGIN } from "./test-database";

type RequestOptions = {
  method?: "POST" | "PATCH";
  cookie?: string;
  origin?: string | null;
  contentType?: string;
  ip?: string;
  rawBody?: string;
};

/** Builds a same-origin JSON request the way the auth screens send it. */
export function jsonRequest(
  path: string,
  body?: unknown,
  options: RequestOptions = {},
) {
  const headers = new Headers();
  if (options.origin !== null)
    headers.set("origin", options.origin ?? APP_ORIGIN);
  headers.set("content-type", options.contentType ?? "application/json");
  headers.set("x-forwarded-for", options.ip ?? "203.0.113.10");
  if (options.cookie) headers.set("cookie", options.cookie);

  return new NextRequest(new URL(path, APP_ORIGIN), {
    method: options.method ?? "POST",
    headers,
    body: options.rawBody ?? JSON.stringify(body ?? {}),
  });
}

export function getRequest(path: string, cookie?: string) {
  const headers = new Headers();
  if (cookie) headers.set("cookie", cookie);
  return new NextRequest(new URL(path, APP_ORIGIN), { headers });
}

/** `mmm_session=<value>` from a response, for the next request. */
export function sessionCookieFrom(response: Response) {
  const header = response.headers.get("set-cookie") ?? "";
  const match = header.match(/mmm_session=([^;]*)/);
  return match ? `mmm_session=${match[1]}` : undefined;
}

export async function body(response: Response) {
  return response.status === 204 ? null : response.json();
}

/** `mmm_verify_pending=<value>` from a response, for the next request. */
export function pendingCookieFrom(response: Response) {
  const header = response.headers.get("set-cookie") ?? "";
  const match = header.match(/mmm_verify_pending=([^;]+)/);
  return match ? `mmm_verify_pending=${match[1]}` : undefined;
}
