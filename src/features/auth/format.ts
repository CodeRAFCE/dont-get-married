import { ROUTES } from "@/lib/routes";
import { LOGIN_NOTICES, type LoginNotice } from "./constants";

/**
 * Shortens an address for confirmation messages, for example
 * `priya@example.com` → `p•••a@example.com`.
 */
export function maskEmail(email: string) {
  const value = email.trim();
  const at = value.indexOf("@");
  if (at < 1) return value;
  const local = value.slice(0, at);
  const domain = value.slice(at);
  const shown =
    local.length <= 2 ? `${local[0]}•` : `${local[0]}•••${local.at(-1)}`;
  return shown + domain;
}

/** "Resend link", or "Resend link in 0:42" while a cooldown runs. */
export function resendLabel(remaining: number) {
  if (remaining === 0) return "Resend link";
  const minutes = Math.floor(remaining / 60);
  const seconds = String(remaining % 60).padStart(2, "0");
  return `Resend link in ${minutes}:${seconds}`;
}

/**
 * Accepts only same-site paths from the server, so a response can never send
 * the browser to another origin.
 */
export function safeNextPath(path: unknown) {
  if (
    typeof path !== "string" ||
    !path.startsWith("/") ||
    path.startsWith("//") ||
    path.includes("\\")
  ) {
    return ROUTES.home;
  }
  return path;
}

const AUTH_PATHS: string[] = [ROUTES.login, ROUTES.register];

/**
 * A `?next=` value worth returning to after login: a same-site path that is
 * not itself a login or sign-up page. Anything else gives `null`.
 */
export function returnPathFrom(value: unknown): string | null {
  if (typeof value !== "string" || safeNextPath(value) !== value) return null;
  const pathname = value.split(/[?#]/)[0];
  return AUTH_PATHS.includes(pathname) ? null : value;
}

export function parseLoginNotice(value: unknown): LoginNotice | undefined {
  return LOGIN_NOTICES.find((notice) => notice === value);
}

/** Login page URL with an optional notice and return path. */
export function loginUrl(notice?: LoginNotice, next?: string) {
  const params = new URLSearchParams();
  if (notice) params.set("notice", notice);
  if (next) params.set("next", next);
  const query = params.toString();
  return query ? `${ROUTES.login}?${query}` : ROUTES.login;
}

/** `125` → `2:05`. */
export function formatCountdown(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}
