"use client";

import { useSyncExternalStore } from "react";
import { localToday } from "@/lib/dates";

const subscribe = () => () => {};

/**
 * Today's date on this device. `null` during server rendering and hydration,
 * so date limits never differ between the server's and the browser's clock.
 */
export function useLocalToday(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => localToday(),
    () => null,
  );
}
