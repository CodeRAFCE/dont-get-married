import "server-only";
import type { NextResponse } from "next/server";
import { getAuthConfig } from "./config";
import { SESSION_COOKIE_NAME } from "./constants";

function baseOptions() {
  return {
    httpOnly: true,
    secure: getAuthConfig().secureCookies,
    sameSite: "lax" as const,
    path: "/",
  };
}

export function setSessionCookie(
  response: NextResponse,
  token: string,
  expiresAt: Date,
) {
  const maxAge = Math.max(
    0,
    Math.ceil((expiresAt.getTime() - Date.now()) / 1000),
  );
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    ...baseOptions(),
    maxAge,
  });
}

/** Tells the browser to delete the login cookie. */
export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    ...baseOptions(),
    maxAge: 0,
  });
}
