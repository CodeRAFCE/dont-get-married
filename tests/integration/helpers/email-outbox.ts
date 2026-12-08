import { vi } from "vitest";
import type { EmailMessage, SendEmailResult } from "@/lib/email/send-email";

/** Messages the app tried to send, newest last. */
export const outbox: EmailMessage[] = [];

let nextResult: SendEmailResult = { ok: true, id: "test-email" };

export const sendEmailMock = vi.fn(async (message: EmailMessage) => {
  outbox.push(message);
  return nextResult;
});

export function failNextEmails(fail: boolean) {
  nextResult = fail ? { ok: false } : { ok: true, id: "test-email" };
}

export function clearOutbox() {
  outbox.length = 0;
  failNextEmails(false);
  sendEmailMock.mockClear();
}

/** The token from the newest email sent to `to`. */
export function latestTokenFor(to: string) {
  const message = outbox.findLast((item) => item.to === to);
  const match = message?.text.match(/[?&]token=([A-Za-z0-9_-]+)/);
  if (!match) throw new Error(`No emailed link for ${to}.`);
  return match[1];
}
