"use client";

import { Button } from "@/components/ui/button";
import {
  SIGN_OUT_FAILED_MESSAGE,
  useSignOut,
} from "@/features/auth/hooks/use-sign-out";
import { NO_ACCESS } from "../copy";

/** The no-access page's primary action. */
export function NoAccessSignOut() {
  const { pending, failed, signOut } = useSignOut();

  return (
    <>
      <Button size="md" className="px-4" onClick={signOut} disabled={pending}>
        {NO_ACCESS.signOut}
      </Button>
      <span className="sr-only" role="status" aria-live="polite">
        {failed && SIGN_OUT_FAILED_MESSAGE}
      </span>
    </>
  );
}
