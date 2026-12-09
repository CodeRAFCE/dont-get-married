import type { AlertMessage } from "@/components/forms/alert";
import type { OrganizerRole } from "./types";

export const STEP_NAMES = {
  1: "Wedding details",
  2: "Personalise",
  3: "Invite your partner",
  4: "Invite family",
} as const;

export const HEADER = {
  label: "Set up your wedding",
  finishLater: "Finish later",
  signOut: "Sign out",
  signingOut: "Signing out…",
};

export const STEP_HEADINGS = {
  1: {
    kicker: "Step 1 of 4 · Required",
    title: "Your beautiful",
    accent: "beginning.",
    after: "",
    lead: "Start with the essentials. Event dates and everything else come later.",
  },
  2: {
    kicker: "Step 2 of 4 · Optional",
    title: "Make it",
    accent: "yours.",
    after: "",
    lead: "Add a cover photo to your wedding workspace. Only your organisers see it.",
  },
  3: {
    kicker: "Step 3 of 4 · Optional",
    title: "Better",
    accent: "together.",
    after: "",
    lead: "Invite your partner to plan with you.",
  },
  4: {
    kicker: "Step 4 of 4 · Optional",
    title: "Bring your",
    accent: "loved ones",
    after: "closer.",
    lead: "Invite family to help plan. They join as managers.",
  },
} as const;

export const JOIN_HINT = {
  label: "Joining an existing wedding",
  title: "Joining an existing wedding?",
  body: "If your partner or family member has already created a wedding, you don't need to create another.",
  action: "Join a wedding",
  inviteLabel: "Pending wedding invitation",
  inviteAction: "View invitation",
};

export function inviteHintTitle(coupleLabel: string) {
  return `You're invited to ${coupleLabel}'s wedding`;
}

export function inviteHintBody(inviterName: string, role: OrganizerRole) {
  return `${inviterName} invited you as ${role === "admin" ? "an admin" : "a manager"}. Join it instead of creating a separate wedding.`;
}

export const DETAILS = {
  partnerOne: "Partner one",
  partnerOnePlaceholder: "e.g. Ananya",
  partnerTwo: "Partner two",
  partnerTwoPlaceholder: "e.g. Kabir",
  title: "Wedding title",
  titlePlaceholder: "Filled in from the names",
  useSuggestion: "Use suggestion",
  titleHelpSuggested: "Suggested from the names. Change it if you like.",
  titleHelpEdited: "Your own title. Shown across your workspace.",
  weddingDate: "Main wedding date",
  weddingDateHelp: "The main celebration. You'll add each event later.",
  timezone: "Time zone",
  location: "Location",
  locationPlaceholder: "City or venue, e.g. Udaipur",
  description: "A few words about your wedding",
  descriptionPlaceholder: "Anything your family should know at a glance",
  optional: "Optional",
  create: "Create wedding",
  creating: "Creating your wedding…",
  save: "Save and continue",
  saving: "Saving…",
  retry: "Try again",
  goToDashboard: "Go to your dashboard",
};

export const DETAILS_ERRORS = {
  partnerOne: "Enter the first partner’s name.",
  partnerTwo: "Enter the second partner’s name.",
  dateMissing: "Choose the main wedding date.",
  datePast: "Choose a date from today onwards.",
  dateTooFar: "Choose a date within the next five years.",
  tooLong: (max: number) => `Use ${max} characters or fewer.`,
};

export const DETAILS_ALERTS = {
  server: {
    kind: "error",
    title: "We couldn’t create your wedding",
    body: "Something went wrong on our side. Your details are still here, so you can try again.",
  },
  network: {
    kind: "warning",
    title: "We couldn’t connect",
    body: "Check your internet connection, then try again. Nothing has been lost.",
  },
  saveFailed: {
    kind: "error",
    title: "We couldn’t save your changes",
    body: "Something went wrong on our side. Your details are still here, so you can try again.",
  },
  conflict: {
    kind: "info",
    title: "Your account already belongs to a wedding",
    body: "Each account can be part of one wedding, so a new one wasn’t created.",
  },
} satisfies Record<string, AlertMessage>;

export const COVER = {
  dropTitle: "Drag a photo here",
  dropHint: "JPG, PNG or WebP, up to 10 MB",
  choose: "Choose a photo",
  replace: "Replace",
  chooseAnother: "Choose another photo",
  remove: "Remove",
  cancel: "Cancel",
  retry: "Try again",
  imageAlt: "Your cover photo",
  help: "No photo? Your workspace keeps its soft arch design. You can add one any time in Wedding Settings.",
  uploaded: "Cover photo uploaded.",
  progressLabel: "Upload progress",
  unavailable:
    "Cover photos are temporarily unavailable. Your workspace keeps its soft arch design, and you can finish setting up your wedding.",
};

export function coverMeta(
  status: "uploading" | "done" | "failed",
  sizeLabel: string,
  progress: number,
) {
  if (status === "uploading") return `Uploading… ${progress}%`;
  if (status === "done") return `${sizeLabel} · uploaded`;
  return `${sizeLabel} · upload didn’t finish`;
}

export const COVER_ERRORS = {
  type: {
    title: "That file type isn’t supported",
    body: "Choose a JPG, PNG or WebP photo.",
  },
  size: (sizeLabel: string) => ({
    title: "That photo is too large",
    body: `Choose a photo under 10 MB. Yours is ${sizeLabel}.`,
  }),
  upload: {
    title: "Upload didn’t finish",
    body: "The connection dropped part-way. Your photo is still selected, so you can try again or choose another photo.",
  },
  replace: {
    title: "Your new photo didn’t upload",
    body: "The connection dropped part-way, so your current cover is unchanged. Try again or choose another photo.",
  },
  remove: {
    title: "We couldn’t remove the photo",
    body: "Check your internet connection, then try again.",
  },
};

export const PARTNER = {
  noteBefore: "They join as an ",
  noteStrong: "equal admin",
  noteAfter:
    ", with the same access as you, once they accept with an account under this email.",
  label: "Partner's email",
  placeholder: "name@example.com",
  send: "Send invitation",
  sending: "Sending…",
  sentLine: "Invited as admin · they'll get an email to accept",
  retry: "Try sending again",
  help: "You can also invite them later from Organisers.",
};

export const PARTNER_ALERTS = {
  duplicate: {
    kind: "warning",
    title: "An invitation is already pending for this email",
    body: "They can accept the earlier invitation, or you can manage it later from Organisers.",
  },
  failed: {
    kind: "error",
    title: "We couldn’t email the invitation",
    body: "The invitation is saved, but the email didn’t go out. Check the address and try sending again.",
  },
  network: {
    kind: "warning",
    title: "We couldn’t connect",
    body: "Check your internet connection, then try again. Nothing has been lost.",
  },
  server: {
    kind: "error",
    title: "We couldn’t send the invitation",
    body: "Something went wrong on our side. Please try again.",
  },
} satisfies Record<string, AlertMessage>;

export const FAMILY = {
  noteStrong: "Managers",
  noteAfter:
    " help with events, tasks, expenses, guests and more as those arrive. Only admins can change wedding settings.",
  label: "Family member's email",
  placeholder: "name@example.com",
  add: "Add",
  listLabel: "Family members to invite",
  role: "Manager",
  empty: "Add one or more emails, then send them together.",
  hintRetry: "Only unsent and failed invitations are sent.",
  hintMore: "You can add more before sending.",
  sending: "Sending…",
  finish: "Finish setup",
  finishWithoutSending: "Finish without sending",
  sendAndFinish: "Send and finish",
};

export function familySendLabel(queued: number, hasFailed: boolean) {
  if (hasFailed) return `Retry failed (${queued})`;
  return queued === 1 ? "Send 1 invitation" : `Send ${queued} invitations`;
}

export function removeLabel(email: string) {
  return `Remove ${email}`;
}

export function familyAlert(
  sent: number,
  failed: number,
  duplicate: number,
): AlertMessage {
  if (failed) {
    return {
      kind: "warning",
      title: `${sent ? `${sent} sent, ` : ""}${failed} couldn’t be sent`,
      body: `Check the address${failed > 1 ? "es" : ""} marked “Couldn’t send”, then try again. Sent invitations won’t be sent twice.`,
    };
  }
  if (duplicate && !sent) {
    return {
      kind: "info",
      title: "Already invited",
      body: "These family members already have a pending invitation.",
    };
  }
  return {
    kind: "success",
    title: `${sent} ${sent === 1 ? "invitation" : "invitations"} sent`,
    body: `They’ll get an email to accept and join as managers.${duplicate ? ` ${duplicate} already had an invitation.` : ""}`,
  };
}

export const EMAIL_ERRORS = {
  partnerEmpty: "Enter your partner’s email address.",
  familyEmpty: "Enter an email address to add.",
  invalid: "Enter a valid email address, like name@example.com.",
  partnerOwn: "That’s your own email. Enter your partner’s address.",
  familyOwn: "That’s your own email.",
  familyPartner: "Your partner is already invited as an admin.",
  familyDuplicate: "This email is already in your list.",
};

export const CHIPS = {
  unsent: "Not sent yet",
  sending: "Sending…",
  sent: "Invitation sent",
  failed: "Couldn't send",
  duplicate: "Already invited",
  awaiting: "Awaiting acceptance",
} as const;

export const FOOTER = {
  back: "Back",
  skip: "Skip for now",
  continue: "Continue",
};

export const PREVIEW = {
  label: "Dashboard preview",
  kicker: "Your wedding",
  partnerOne: "Partner one",
  partnerTwo: "Partner two",
  titleFallback: "Your wedding title",
  noDate: "Add a date to start the countdown",
  organisers: "Organisers",
  you: "You",
  youLine: "Admin · created this wedding",
  invitedLine: "Invited · awaiting acceptance",
  admin: "Admin",
  manager: "Manager",
  notes: {
    1: "This is how your wedding will appear at the top of your dashboard.",
    2: "The cover shows only inside your workspace, not on the guest website.",
    3: "Invitations stay pending until each person accepts.",
    4: "Invitations stay pending until each person accepts.",
  },
};

export function countdownText(days: number | null) {
  if (days === null) return { value: "—", unit: PREVIEW.noDate };
  if (days === 0) return { value: "Today", unit: "is the day" };
  return { value: String(days), unit: days === 1 ? "day to go" : "days to go" };
}

export const COMPLETE = {
  kicker: "Your wedding space is ready",
  admin: "You're the admin of this wedding",
  coverAdded: "Cover photo added",
  coverNone: "No cover photo yet, using the arch design",
  partnerInvited: "Partner invited as admin · awaiting acceptance",
  partnerNone: "Partner not invited yet",
  familyNone: "No family invited yet",
  goToDashboard: "Go to dashboard",
  later: "Anything you skipped can be done later from your dashboard.",
};

export function familyInvitedText(count: number) {
  return count === 1
    ? "1 family member invited as manager"
    : `${count} family members invited as managers`;
}

export function stepAriaLabel(
  step: number,
  name: string,
  state: "done" | "skipped" | "current" | "upcoming",
) {
  const suffix =
    state === "done"
      ? " (completed)"
      : state === "skipped"
        ? " (skipped)"
        : state === "current"
          ? " (current step)"
          : "";
  return `Step ${step}: ${name}${suffix}${step > 1 ? ", optional" : ""}`;
}
