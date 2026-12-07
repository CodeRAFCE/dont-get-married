import "server-only";
import { renderActionEmail } from "@/lib/email/action-email-layout";
import type { EmailMessage } from "@/lib/email/send-email";
import { ROUTES } from "@/lib/routes";
import { RESET_LINK_LIFETIME_MINUTES, RESET_TOKEN_PARAM } from "../constants";

export function resetPasswordMessage(input: {
  to: string;
  fullName: string;
  appBaseUrl: string;
  token: string;
}): EmailMessage {
  const url = new URL(ROUTES.resetPassword, `${input.appBaseUrl}/`);
  url.searchParams.set(RESET_TOKEN_PARAM, input.token);

  const { html, text } = renderActionEmail({
    greetingName: input.fullName,
    intro:
      "We received a request to reset the password for your Make My Marriage account.",
    actionLabel: "Choose a new password",
    actionUrl: url.toString(),
    footnote: `This link works for ${RESET_LINK_LIFETIME_MINUTES} minutes and can be used once. If you didn't ask to reset your password, you can ignore this email.`,
  });

  return {
    to: input.to,
    subject: "Reset your Make My Marriage password",
    html,
    text,
  };
}
