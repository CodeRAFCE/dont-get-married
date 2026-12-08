"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { logout } from "../client/auth-client";
import { loginUrl } from "../format";
import { Spinner } from "@/components/forms/spinner";

/**
 * Ends this device's login on the server, then reloads into the login page so
 * no signed-in page stays in the client cache. Stays put if the server could
 * not be reached, because the login would still be active.
 */
export function SignOutButton({ className }: { className?: string }) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setPending(true);
    setFailed(false);
    const result = await logout();
    if (result.ok) {
      window.location.replace(loginUrl("signed-out"));
      return;
    }
    setPending(false);
    setFailed(true);
  }

  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      <Button
        variant="outline"
        disabled={pending}
        onClick={() => void signOut()}
      >
        {pending ? <Spinner /> : <LogOut aria-hidden="true" />}
        {pending ? "Signing out…" : "Sign out"}
      </Button>
      <p role="status" aria-live="polite" className="text-sm text-destructive">
        {failed &&
          "We couldn't sign you out. Check your connection and try again."}
      </p>
    </div>
  );
}
