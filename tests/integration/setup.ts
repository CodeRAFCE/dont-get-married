import { vi } from "vitest";

// `server-only` throws outside a React Server environment.
vi.mock("server-only", () => ({}));

// Email is the only external service; tests read the links it would send.
vi.mock("@/lib/email/send-email", async () => {
  const { sendEmailMock } = await import("./helpers/email-outbox");
  return { sendEmail: sendEmailMock };
});
