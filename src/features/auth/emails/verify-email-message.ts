import "server-only";
import { renderActionEmail } from "@/lib/email/action-email-layout";
import type { EmailMessage } from "@/lib/email/send-email";
import {
  RESET_TOKEN_PARAM,
  VERIFY_EMAIL_PATH,
  VERIFY_LINK_LIFETIME_HOURS,
} from "../constants";

export function verifyEmailMessage(input: {
  to: string;
  fullName: string;
  appBaseUrl: string;
  token: string;
}): EmailMessage {
  const url = new URL(VERIFY_EMAIL_PATH, `${input.appBaseUrl}/`);
  url.searchParams.set(RESET_TOKEN_PARAM, input.token);

  const { html, text } = renderActionEmail({
    greetingName: input.fullName,
    intro:
      "Confirm your email address to finish setting up your Make My Marriage account.",
    actionLabel: "Verify email",
    actionUrl: url.toString(),
    footnote: `This link works for ${VERIFY_LINK_LIFETIME_HOURS} hours. If you didn't create an account, you can ignore this email.`,
  });

  return {
    to: input.to,
    subject: "Verify your email for Make My Marriage",
    html,
    text,
  };
}
