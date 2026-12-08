"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { REDIRECT_DELAY_MS } from "../constants";

/** Navigates to `path` after a short pause; does nothing while it is null. */
export function useDelayedRedirect(path: string | null) {
  const router = useRouter();

  useEffect(() => {
    if (!path) return;
    const timer = window.setTimeout(
      () => router.replace(path),
      REDIRECT_DELAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [path, router]);
}
