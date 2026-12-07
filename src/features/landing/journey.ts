/**
 * Section anchors shared by the header, journey cards and footer.
 * `header/landing-header.module.css` highlights the active link with matching `#id` selectors.
 */
export const sectionIds = {
  plan: "plan",
  invite: "invite",
  celebrate: "celebrate",
  remember: "remember",
} as const;

export const journeySteps = [
  {
    id: sectionIds.plan,
    title: "Plan",
    summary: "Ceremonies, checklists, vendors and expenses in one workspace.",
  },
  {
    id: sectionIds.invite,
    title: "Invite",
    summary: "A private wedding website with a personal link for each guest.",
  },
  {
    id: sectionIds.celebrate,
    title: "Celebrate",
    summary: "Help faraway loved ones watch the ceremonies they’re invited to.",
  },
  {
    id: sectionIds.remember,
    title: "Remember",
    summary: "Gather the day’s photos in private albums.",
  },
] as const;
