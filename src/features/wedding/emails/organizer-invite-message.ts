import "server-only";
import { renderActionEmail } from "@/lib/email/action-email-layout";
import type { EmailMessage } from "@/lib/email/send-email";
import { ROUTES } from "@/lib/routes";
import {
  INVITE_LIFETIME_DAYS,
  INVITE_TOKEN_PARAM,
  type OrganizerRole,
} from "../constants";

export function organizerInviteMessage(input: {
  to: string;
  inviterName: string;
  coupleLabel: string;
  role: OrganizerRole;
  appBaseUrl: string;
  token: string;
}): EmailMessage {
  const url = new URL(ROUTES.joinWedding, `${input.appBaseUrl}/`);
  url.searchParams.set(INVITE_TOKEN_PARAM, input.token);
  const roleText =
    input.role === "admin"
      ? "an admin, with full access to the wedding"
      : "a manager, to help with the planning";

  const { html, text } = renderActionEmail({
    greetingName: "there",
    intro: `${input.inviterName} invited you to help plan the wedding of ${input.coupleLabel} on Make My Marriage, as ${roleText}.`,
    actionLabel: "View invitation",
    actionUrl: url.toString(),
    footnote: `This invitation works for ${INVITE_LIFETIME_DAYS} days. If you weren't expecting it, you can ignore this email.`,
  });

  return {
    to: input.to,
    subject: `${input.inviterName} invited you to ${input.coupleLabel}’s wedding`,
    html,
    text,
  };
}
