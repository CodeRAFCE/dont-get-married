import "server-only";
import { Resend } from "resend";
import { z } from "zod";

const emailConfigSchema = z.object({
  RESEND_API_KEY: z.string().trim().min(1),
  // Development uses Resend's test sender, which delivers only to the
  // Resend account owner's address.
  EMAIL_FROM: z
    .string()
    .trim()
    .min(1)
    .prefault("Make My Marriage <onboarding@resend.dev>"),
});

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export type SendEmailResult = { ok: true; id: string } | { ok: false };

const SEND_TIMEOUT_MS = 10_000;

let client: { apiKey: string; resend: Resend } | undefined;

function getClient(apiKey: string) {
  if (client?.apiKey !== apiKey) {
    client = { apiKey, resend: new Resend(apiKey) };
  }
  return client.resend;
}

/**
 * Sends one transactional email through Resend and reports the outcome
 * truthfully. Never throws and never logs the message body, because it can
 * contain a single-use link.
 */
export async function sendEmail(
  message: EmailMessage,
): Promise<SendEmailResult> {
  const config = emailConfigSchema.safeParse(process.env);
  if (!config.success) {
    console.error("Email is not configured: set RESEND_API_KEY.");
    return { ok: false };
  }

  try {
    const send = getClient(config.data.RESEND_API_KEY).emails.send({
      from: config.data.EMAIL_FROM,
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
    });
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("timeout")), SEND_TIMEOUT_MS),
    );
    const { data, error } = await Promise.race([send, timeout]);
    if (error || !data) {
      console.error("Email delivery failed:", error?.name ?? "no response");
      return { ok: false };
    }
    return { ok: true, id: data.id };
  } catch (error) {
    console.error(
      "Email delivery failed:",
      error instanceof Error ? error.message : "unknown",
    );
    return { ok: false };
  }
}
