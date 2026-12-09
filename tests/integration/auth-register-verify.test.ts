import { describe, expect, it } from "vitest";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as resendVerification } from "@/app/api/auth/resend-verification/route";
import { GET as verificationStatus } from "@/app/api/auth/verification-status/route";
import { POST as verifyEmail } from "@/app/api/auth/verify-email/route";
import { AuthToken } from "@/features/auth/models/auth-token";
import { User } from "@/features/auth/models/user";
import { hashToken } from "@/lib/auth/tokens";
import { PASSWORD, registerAccount } from "./helpers/accounts";
import { failNextEmails, latestTokenFor, outbox } from "./helpers/email-outbox";
import {
  body,
  getRequest,
  jsonRequest,
  pendingCookieFrom,
  sessionCookieFrom,
} from "./helpers/requests";
import { setupTestDatabase } from "./helpers/test-database";

setupTestDatabase();

function verify(token: string) {
  return verifyEmail(jsonRequest("/api/auth/verify-email", { token }));
}

describe("POST /api/auth/register", () => {
  it("creates one unverified account, stores only a hash and emails a link", async () => {
    const response = await registerAccount("Priya@Example.com");

    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(sessionCookieFrom(response)).toBeUndefined();
    expect(pendingCookieFrom(response)).toBeDefined();
    expect(await body(response)).toEqual({
      data: {
        user: {
          id: expect.any(String),
          fullName: "Priya Sharma",
          email: "Priya@Example.com",
          emailVerified: false,
        },
        verificationEmail: "sent",
      },
    });

    const user = await User.findOne().lean();
    expect(user?.emailNormalized).toBe("priya@example.com");
    expect(user?.passwordHash).toMatch(/^\$argon2id\$/);
    expect(user?.passwordHash).not.toContain(PASSWORD);

    const token = latestTokenFor("Priya@Example.com");
    const stored = await AuthToken.findOne().lean();
    expect(stored?.tokenHash).toBe(hashToken(token));
    expect(JSON.stringify(stored)).not.toContain(token);
  });

  it("requires fresh mailbox proof for a legacy verification timestamp", async () => {
    const email = "legacy@example.com";
    await registerAccount(email);
    await User.updateOne(
      { emailNormalized: email },
      { $set: { emailVerifiedAt: new Date() } },
    );
    const response = await login(
      jsonRequest("/api/auth/login", { email, password: PASSWORD }),
    );
    expect((await body(response)).error.code).toBe("PASSWORD_RESET_REQUIRED");
    expect(sessionCookieFrom(response)).toBeUndefined();
  });
  it("rejects a duplicate email, ignoring case and spaces", async () => {
    await registerAccount("priya@example.com");
    const response = await registerAccount("  PRIYA@example.com ");

    expect(response.status).toBe(409);
    expect((await body(response)).error.code).toBe("ACCOUNT_CONFLICT");
    expect(await User.countDocuments()).toBe(1);
  });

  it("creates exactly one account from concurrent sign-ups", async () => {
    const responses = await Promise.all([
      registerAccount("same@example.com"),
      registerAccount("same@example.com"),
    ]);

    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await User.countDocuments()).toBe(1);
  });

  it("reports a failed verification email but keeps the account", async () => {
    failNextEmails(true);
    const response = await registerAccount("priya@example.com");

    expect(response.status).toBe(201);
    expect((await body(response)).data.verificationEmail).toBe("failed");
    expect(await User.countDocuments()).toBe(1);
  });

  it("returns field messages for invalid input", async () => {
    const response = await registerAccount("not-an-email", "short");

    expect(response.status).toBe(422);
    const { error } = await body(response);
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(Object.keys(error.fields).sort()).toEqual(["email", "password"]);
    expect(await User.countDocuments()).toBe(0);
  });
});

describe("POST /api/auth/verify-email", () => {
  it("verifies the email once and then rejects the used link", async () => {
    await registerAccount("priya@example.com");
    const token = latestTokenFor("priya@example.com");

    const first = await verify(token);
    expect(first.status).toBe(200);
    expect(await body(first)).toEqual({
      data: {
        status: "verified",
        maskedEmail: "p•••a@example.com",
        nextPath: "/login",
      },
    });
    expect((await User.findOne().lean())?.emailVerifiedAt).toBeInstanceOf(Date);

    const second = await verify(token);
    expect(second.status).toBe(200);
    expect((await body(second)).data.status).toBe("alreadyVerified");
  });

  it("rejects a replaced link while the account is unverified", async () => {
    await registerAccount("priya@example.com");
    const oldToken = latestTokenFor("priya@example.com");
    await resendVerification(
      jsonRequest("/api/auth/resend-verification", {
        email: "priya@example.com",
      }),
    );
    const response = await verify(oldToken);
    expect(response.status).toBe(404);
    expect((await body(response)).error.code).toBe("TOKEN_INVALID");
  });

  it("answers 410 for an expired link and 404 for an unknown one", async () => {
    await registerAccount("priya@example.com");
    const token = latestTokenFor("priya@example.com");
    await AuthToken.updateOne(
      {},
      { $set: { expiresAt: new Date(Date.now() - 1000) } },
    );

    const expired = await verify(token);
    expect(expired.status).toBe(410);
    expect((await body(expired)).error.details).toEqual({
      maskedEmail: "p•••a@example.com",
    });
    expect((await verify("x".repeat(43))).status).toBe(404);
    expect((await User.findOne().lean())?.emailVerifiedAt).toBeUndefined();
  });

  it("rejects a link for an address the account no longer uses", async () => {
    await registerAccount("priya@example.com");
    const token = latestTokenFor("priya@example.com");
    await User.updateOne({}, { $set: { emailNormalized: "new@example.com" } });

    expect((await verify(token)).status).toBe(404);
    // The failed attempt rolled back, so the token was not spent.
    expect((await AuthToken.findOne().lean())?.consumedAt).toBeUndefined();
  });
});

describe("POST /api/auth/resend-verification", () => {
  it("sends a new link that replaces the old one", async () => {
    await registerAccount("priya@example.com");
    const oldToken = latestTokenFor("priya@example.com");

    const response = await resendVerification(
      jsonRequest("/api/auth/resend-verification", {
        email: "priya@example.com",
      }),
    );
    expect(response.status).toBe(202);

    const newToken = latestTokenFor("priya@example.com");
    expect(newToken).not.toBe(oldToken);
    expect((await verify(oldToken)).status).toBe(404);
    expect((await verify(newToken)).status).toBe(200);
  });

  it("sends a fresh link to the account behind an expired one", async () => {
    await registerAccount("priya@example.com");
    const oldToken = latestTokenFor("priya@example.com");
    await AuthToken.updateOne(
      {},
      { $set: { expiresAt: new Date(Date.now() - 1000) } },
    );
    const response = await resendVerification(
      jsonRequest("/api/auth/resend-verification", { token: oldToken }),
    );
    expect(response.status).toBe(202);
    const newToken = latestTokenFor("priya@example.com");
    expect(newToken).not.toBe(oldToken);
    expect((await verify(newToken)).status).toBe(200);
  });

  it("sends to the account this browser is waiting on", async () => {
    const created = await registerAccount("priya@example.com");
    const cookie = pendingCookieFrom(created);
    const before = outbox.length;
    const response = await resendVerification(
      jsonRequest("/api/auth/resend-verification", {}, { cookie }),
    );
    expect(response.status).toBe(202);
    expect(outbox).toHaveLength(before + 1);

    const anonymous = await resendVerification(
      jsonRequest("/api/auth/resend-verification", {}),
    );
    expect(anonymous.status).toBe(202);
    expect(outbox).toHaveLength(before + 1);
  });

  it("answers 202 without sending for unknown or verified accounts", async () => {
    const response = await resendVerification(
      jsonRequest("/api/auth/resend-verification", {
        email: "nobody@example.com",
      }),
    );
    expect(response.status).toBe(202);
    expect(outbox).toHaveLength(0);
  });
});

describe("unverified sign-in", () => {
  it("answers 403 without a session when the password is right", async () => {
    await registerAccount("priya@example.com");
    const response = await login(
      jsonRequest("/api/auth/login", {
        email: "priya@example.com",
        password: PASSWORD,
      }),
    );

    expect(response.status).toBe(403);
    expect((await body(response)).error.code).toBe("EMAIL_NOT_VERIFIED");
    expect(sessionCookieFrom(response)).toBeUndefined();
    expect(pendingCookieFrom(response)).toBeDefined();
  });
});

describe("GET /api/auth/verification-status", () => {
  it("reports the waiting account until it is verified", async () => {
    const created = await registerAccount("priya@example.com");
    const cookie = pendingCookieFrom(created);

    const before = await verificationStatus(
      getRequest("/api/auth/verification-status", cookie),
    );
    expect(await body(before)).toEqual({
      data: { verified: false, maskedEmail: "p•••a@example.com" },
    });

    await verify(latestTokenFor("priya@example.com"));
    const after = await verificationStatus(
      getRequest("/api/auth/verification-status", cookie),
    );
    expect((await body(after)).data.verified).toBe(true);
  });

  it("answers 401 without a valid cookie", async () => {
    for (const cookie of [undefined, "mmm_verify_pending=forged"]) {
      const response = await verificationStatus(
        getRequest("/api/auth/verification-status", cookie),
      );
      expect(response.status).toBe(401);
    }
  });
});
