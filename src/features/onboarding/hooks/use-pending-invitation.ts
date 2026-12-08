"use client";

import { useEffect, useState } from "react";
import { listMyInvitations } from "../client/onboarding-client";
import type { PendingInvitation } from "../types";

/**
 * The first pending organizer invitation for this email, if any. A failed
 * lookup leaves the generic Join hint in place.
 */
export function usePendingInvitation() {
  const [invitation, setInvitation] = useState<PendingInvitation | null>(null);

  useEffect(() => {
    let active = true;
    void listMyInvitations().then((result) => {
      if (active && result.ok) setInvitation(result.data[0] ?? null);
    });
    return () => {
      active = false;
    };
  }, []);

  return invitation;
}
