import { ROUTES } from "@/lib/routes";
import type { Countdown } from "./countdown";

export const PAGE_TITLE = "Dashboard";

export const HEADER = {
  kicker: "Your wedding",
  today: "Today's the day",
  after: "Happily married",
} as const;

/** "70 days to go" is split: the number is styled on its own. */
export function daysToGoUnit(days: number) {
  return days === 1 ? "day to go" : "days to go";
}

/** The line under the countdown. */
export function countdownSubline(
  countdown: Countdown,
  activeEventCount: number,
) {
  if (countdown.kind === "after")
    return "Your workspace and memories stay here";
  if (activeEventCount === 0) return "No events added yet";
  return activeEventCount === 1 ? "1 event" : `${activeEventCount} events`;
}

export type SetupStep = {
  id: string;
  title: string;
  detail: string;
  href: string;
};

export const SETUP = {
  title: "Set up your wedding",
  hint: "A few first steps, whenever you're ready",
  /**
   * V0.1 steps. "Invite family to plan" joins when Organizers is built;
   * guest list and budget join with their modules.
   */
  steps: [
    {
      id: "first-event",
      title: "Add your first event",
      detail: "Mehendi, ceremony, reception…",
      href: ROUTES.addEvent,
    },
  ] satisfies SetupStep[],
} as const;

export const UPCOMING = {
  title: "Coming up next",
  viewAll: "View all events",
  add: "Add event",
  emptyTitle: "No events yet",
  emptyBody:
    "Add the ceremonies you’re planning. Every wedding is different, so add only the ones you need.",
  emptyAction: "Add event",
} as const;

export const LOAD_ERROR = {
  title: "We couldn't load your dashboard",
  body: "Something went wrong on our side. Your wedding details are safe. Please try again.",
  retry: "Try again",
  reference: (digest: string) => `Reference ${digest}`,
} as const;

export const LOADING_LABEL = "Loading your dashboard";
