"use client";

import { useState } from "react";
import { logout } from "../client/auth-client";
import { loginUrl } from "../format";

/**
 * Ends this device's login on the server, then reloads into the login page so
 * no signed-in page stays in the client cache. Stays put if the server could
 * not be reached, because the login would still be active. `next` sends the
 * login page back there afterwards, such as an invitation for another email.
 */
export function useSignOut(next?: string) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setPending(true);
    setFailed(false);
    const result = await logout();
    if (result.ok) {
      window.location.replace(loginUrl("signed-out", next));
      return;
    }
    setPending(false);
    setFailed(true);
  }

  return { pending, failed, signOut: () => void signOut() };
}

export const SIGN_OUT_FAILED_MESSAGE =
  "We couldn't sign you out. Check your connection and try again.";
