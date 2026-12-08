import { daysBetween, todayInTimeZone } from "@/lib/dates";

export type Countdown =
  { kind: "before"; days: number } | { kind: "today" } | { kind: "after" };

/**
 * Days until the wedding, counted from today's date in the wedding's time
 * zone, never negative. Compute it on the server so the page shows one
 * answer whatever the viewer's clock says.
 */
export function countdownFor(
  weddingDate: string,
  timeZone: string,
  now = new Date(),
): Countdown {
  const days = daysBetween(todayInTimeZone(timeZone, now), weddingDate);
  if (days > 0) return { kind: "before", days };
  return days === 0 ? { kind: "today" } : { kind: "after" };
}
