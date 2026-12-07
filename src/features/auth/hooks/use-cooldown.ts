"use client";

import { useCallback, useEffect, useState } from "react";

/** Counts down whole seconds; `start()` restarts the wait, optionally for a different length. */
export function useCooldown(seconds: number, { startNow = false } = {}) {
  const [endsAt, setEndsAt] = useState<number | null>(() =>
    startNow ? Date.now() + seconds * 1000 : null,
  );
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (endsAt === null) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= endsAt) {
        setEndsAt(null);
        window.clearInterval(timer);
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [endsAt]);

  const start = useCallback(
    (length = seconds) => {
      const current = Date.now();
      setNow(current);
      setEndsAt(current + length * 1000);
    },
    [seconds],
  );

  const remaining =
    endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - now) / 1000));
  return { remaining, start };
}
