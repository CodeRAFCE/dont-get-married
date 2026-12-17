import { Calendar, LayoutDashboard, type LucideIcon } from "lucide-react";
import { ROUTES } from "@/lib/routes";
import type { OrganizerRole, WorkspacePage } from "./types";

export type NavItem = {
  page: WorkspacePage;
  label: string;
  href: string;
  icon: LucideIcon;
  /** `admin` hides the entry from managers. */
  access: "all" | "admin";
};

export type NavGroup = { label: string; items: NavItem[] };

/**
 * Sidebar entries released in V0.1. Organizers and Wedding Settings join the
 * Administration group once their pages are designed and built.
 */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [
      {
        page: "dashboard",
        label: "Dashboard",
        href: ROUTES.dashboard,
        icon: LayoutDashboard,
        access: "all",
      },
    ],
  },
  {
    label: "Wedding planning",
    items: [
      {
        page: "events",
        label: "Events",
        href: ROUTES.events,
        icon: Calendar,
        access: "all",
      },
    ],
  },
];

/** The groups this role can see, without empty groups. */
export function navGroupsFor(role: OrganizerRole) {
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => item.access === "all" || role === "admin",
    ),
  })).filter((group) => group.items.length > 0);
}
