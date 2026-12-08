import "server-only";
import { redirect } from "next/navigation";
import { loginUrl } from "../format";
import { getCurrentSession, type Session } from "./session";

/**
 * For protected pages: the current session, or a redirect to login that
 * returns to `path` afterwards. Call it at the top of every organizer page.
 */
export async function requirePageSession(path: string): Promise<Session> {
  const session = await getCurrentSession();
  if (!session) redirect(loginUrl("login-required", path));
  return session;
}
