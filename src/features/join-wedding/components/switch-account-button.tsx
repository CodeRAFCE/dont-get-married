"use client";

import { useEffect } from "react";
import { useSignOut } from "@/features/auth/hooks/use-sign-out";
import { TOASTS, UNAVAILABLE_ACTIONS } from "../copy";
import { BusyButton } from "./busy-button";

type SwitchAccountButtonProps = {
  /** Page to return to after logging in with the invited email. */
  returnPath: string;
  onToast: (text: string) => void;
  className?: string;
};

/**
 * "Log in with the invited email": signs this account out first, because the
 * login page sends anyone already signed in straight back.
 */
export function SwitchAccountButton({
  returnPath,
  onToast,
  className,
}: SwitchAccountButtonProps) {
  const { pending, failed, signOut } = useSignOut(returnPath);

  useEffect(() => {
    if (failed) onToast(TOASTS.signOutFailed);
  }, [failed, onToast]);

  return (
    <BusyButton
      pending={pending}
      pendingLabel={UNAVAILABLE_ACTIONS.login}
      onClick={signOut}
      className={className}
    >
      {UNAVAILABLE_ACTIONS.login}
    </BusyButton>
  );
}
