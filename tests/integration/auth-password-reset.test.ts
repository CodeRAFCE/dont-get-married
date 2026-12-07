import { describe, expect, it } from "vitest";
import { POST as forgotPassword } from "@/app/api/auth/forgot-password/route";
import { POST as login } from "@/app/api/auth/login/route";
import { GET as me } from "@/app/api/auth/me/route";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as resetPassword } from "@/app/api/auth/reset-password/route";
import { POST as checkResetToken } from "@/app/api/auth/reset-password/check/route";
import { AuthLogin } from "@/features/auth/models/auth-login";
import { AuthToken } from "@/features/auth/models/auth-token";
import { User } from "@/features/auth/models/user";
import {
  createVerifiedAccount,
  loginAs,
  PASSWORD,
  registerAccount,
} from "./helpers/accounts";
import { latestTokenFor, outbox } from "./helpers/email-outbox";
import { body, getRequest, jsonRequest } from "./helpers/requests";
import { setupTestDatabase } from "./helpers/test-database";

setupTestDatabase();

const NEW_PASSWORD = "Sangeet2028";

function requestReset(email: string, ip?: string) {
  return forgotPassword(
    jsonRequest("/api/auth/forgot-password", { email }, { ip }),
  );
}

function check(token: string) {
  return checkResetToken(
    jsonRequest("/api/auth/reset-password/check", { token }),
  );
}

function reset(token: string, password = NEW_PASSWORD) {
  return resetPassword(
    jsonRequest("/api/auth/reset-password", { token, password }),
  );
}

function tryLogin(email: string, password: string) {
  return login(jsonRequest("/api/auth/login", { email, password }));
}

describe("POST /api/auth/forgot-password", () => {
  it("gives the same 202 for known and unknown emails", async () => {
    await createVerifiedAccount("priya@example.com");
    outbox.length = 0;

    const known = await requestReset("priya@example.com");
    const unknown = await requestReset("nobody@example.com");

    expect(known.status).toBe(202);
    expect(unknown.status).toBe(202);
    expect(await body(known)).toEqual(await body(unknown));
    expect(outbox.map((message) => message.to)).toEqual(["priya@example.com"]);
  });

  it("limits reset emails to 3 per address in 15 minutes", async () => {
    await createVerifiedAccount("priya@example.com");
    for (let i = 0; i < 3; i += 1) {
      expect((await requestReset("priya@example.com")).status).toBe(202);
    }
    const limited = await requestReset("priya@example.com");
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).not.toBeNull();
  });
});

describe("reset link check and reset", () => {
  it("checks without using up the link, then resets once", async () => {
    await createVerifiedAccount("priya@example.com");
    await requestReset("priya@example.com");
    const token = latestTokenFor("priya@example.com");

    for (let i = 0; i < 2; i += 1) {
      const checked = await check(token);
      expect(checked.status).toBe(200);
      expect(await body(checked)).toEqual({
        data: { status: "valid", email: "priya@example.com" },
      });
    }

    const first = await reset(token);
    expect(first.status).toBe(200);
    expect(await body(first)).toEqual({
      data: { status: "passwordUpdated", nextPath: "/login" },
    });

    const second = await reset(token, "Another2029");
    expect(second.status).toBe(404);
    expect((await body(second)).error.code).toBe("TOKEN_INVALID");
    expect((await check(token)).status).toBe(404);
  });

  it("changes the password and signs out every device", async () => {
    await createVerifiedAccount("priya@example.com");
    const laptop = await loginAs("priya@example.com");
    const phone = await loginAs("priya@example.com");
    await requestReset("priya@example.com");

    expect((await reset(latestTokenFor("priya@example.com"))).status).toBe(200);

    expect((await me(getRequest("/api/auth/me", laptop))).status).toBe(401);
    expect((await me(getRequest("/api/auth/me", phone))).status).toBe(401);
    expect(
      await AuthLogin.countDocuments({ revokedAt: { $exists: false } }),
    ).toBe(0);
    expect((await User.findOne().lean())?.authVersion).toBe(1);

    expect((await tryLogin("priya@example.com", PASSWORD)).status).toBe(401);
    expect((await tryLogin("priya@example.com", NEW_PASSWORD)).status).toBe(
      200,
    );
  });

  it("answers 410 for an expired link without changing the password", async () => {
    await createVerifiedAccount("priya@example.com");
    await requestReset("priya@example.com");
    const token = latestTokenFor("priya@example.com");
    await AuthToken.updateOne(
      { purpose: "resetPassword" },
      { $set: { expiresAt: new Date(Date.now() - 1000) } },
    );

    expect((await check(token)).status).toBe(410);
    const response = await reset(token);
    expect(response.status).toBe(410);
    expect((await body(response)).error.code).toBe("TOKEN_EXPIRED");
    expect((await tryLogin("priya@example.com", PASSWORD)).status).toBe(200);
  });

  it("retires an older link when a new one is requested", async () => {
    await createVerifiedAccount("priya@example.com");
    await requestReset("priya@example.com");
    const oldToken = latestTokenFor("priya@example.com");
    await requestReset("priya@example.com");

    expect((await check(oldToken)).status).toBe(404);
    expect((await check(latestTokenFor("priya@example.com"))).status).toBe(200);
  });

  it("rejects a weak new password and keeps the link usable", async () => {
    await createVerifiedAccount("priya@example.com");
    await requestReset("priya@example.com");
    const token = latestTokenFor("priya@example.com");

    const response = await reset(token, "onlyletters");
    expect(response.status).toBe(422);
    expect(Object.keys((await body(response)).error.fields)).toEqual([
      "password",
    ]);
    expect((await check(token)).status).toBe(200);
  });

  it("lets only one of two concurrent resets succeed", async () => {
    await createVerifiedAccount("priya@example.com");
    await requestReset("priya@example.com");
    const token = latestTokenFor("priya@example.com");

    const statuses = (
      await Promise.all([reset(token, "First2030"), reset(token, "Second2030")])
    ).map((response) => response.status);
    expect(statuses.filter((status) => status === 200)).toHaveLength(1);
    expect((await User.findOne().lean())?.authVersion).toBe(1);
  });

  it("verifies the email of an unverified account it resets", async () => {
    await registerAccount("priya@example.com");
    await requestReset("priya@example.com");

    expect((await reset(latestTokenFor("priya@example.com"))).status).toBe(200);
    expect((await User.findOne().lean())?.emailVerifiedAt).toBeInstanceOf(Date);
    expect((await tryLogin("priya@example.com", NEW_PASSWORD)).status).toBe(
      200,
    );
  });
});

describe("request guards", () => {
  it("rejects cross-site, missing-origin and non-JSON requests", async () => {
    const payload = {
      fullName: "Priya",
      email: "priya@example.com",
      password: PASSWORD,
    };
    const crossSite = await register(
      jsonRequest("/api/auth/register", payload, {
        origin: "https://evil.example",
      }),
    );
    const noOrigin = await register(
      jsonRequest("/api/auth/register", payload, { origin: null }),
    );
    const form = await register(
      jsonRequest("/api/auth/register", payload, {
        contentType: "application/x-www-form-urlencoded",
      }),
    );

    expect(crossSite.status).toBe(403);
    expect((await body(crossSite)).error.code).toBe("ORIGIN_REJECTED");
    expect(noOrigin.status).toBe(403);
    expect(form.status).toBe(415);
    expect(await User.countDocuments()).toBe(0);
  });

  it("answers 400 for malformed JSON", async () => {
    const response = await register(
      jsonRequest("/api/auth/register", undefined, { rawBody: "{not json" }),
    );
    expect(response.status).toBe(400);
    expect((await body(response)).error.code).toBe("INVALID_JSON");
  });
});
