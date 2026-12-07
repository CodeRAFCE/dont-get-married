import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { GET as me } from "@/app/api/auth/me/route";
import { AuthLogin } from "@/features/auth/models/auth-login";
import { User } from "@/features/auth/models/user";
import { createVerifiedAccount, loginAs, PASSWORD } from "./helpers/accounts";
import {
  body,
  getRequest,
  jsonRequest,
  sessionCookieFrom,
} from "./helpers/requests";
import { setupTestDatabase } from "./helpers/test-database";

setupTestDatabase();

afterEach(() => {
  vi.useRealTimers();
});

function logoutWith(cookie?: string, origin?: string | null) {
  return logout(jsonRequest("/api/auth/logout", undefined, { cookie, origin }));
}

describe("POST /api/auth/login", () => {
  it("returns the account context and sets a secure-by-default cookie", async () => {
    await createVerifiedAccount("priya@example.com");
    const response = await login(
      jsonRequest("/api/auth/login", {
        email: "PRIYA@example.com",
        password: PASSWORD,
      }),
    );

    expect(response.status).toBe(200);
    expect(await body(response)).toEqual({
      data: {
        user: {
          id: expect.any(String),
          fullName: "Priya Sharma",
          email: "priya@example.com",
          emailVerified: true,
        },
        membership: null,
        nextPath: "/onboarding",
      },
    });

    const setCookie = response.headers.get("set-cookie") ?? "";
    expect(setCookie).toMatch(/mmm_session=[^;]+/);
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=lax/i);
    expect(setCookie).toMatch(/Max-Age=2592000/);
    expect(await AuthLogin.countDocuments()).toBe(1);
  });

  it("gives the same 401 for a wrong password and an unknown email", async () => {
    await createVerifiedAccount("priya@example.com");
    const wrong = await login(
      jsonRequest("/api/auth/login", {
        email: "priya@example.com",
        password: "Wrong2027",
      }),
    );
    const unknown = await login(
      jsonRequest("/api/auth/login", {
        email: "nobody@example.com",
        password: PASSWORD,
      }),
    );

    for (const response of [wrong, unknown]) {
      expect(response.status).toBe(401);
      expect((await body(response)).error.code).toBe("INVALID_CREDENTIALS");
      expect(response.headers.get("set-cookie")).toBeNull();
    }
    expect(await AuthLogin.countDocuments()).toBe(0);
  });

  it("locks an email and address pair after 10 failed attempts", async () => {
    await createVerifiedAccount("priya@example.com");
    const attempt = (password: string) =>
      login(
        jsonRequest("/api/auth/login", {
          email: "priya@example.com",
          password,
        }),
      );

    for (let i = 0; i < 10; i += 1) {
      expect((await attempt("Wrong2027")).status).toBe(401);
    }
    const locked = await attempt(PASSWORD);
    expect(locked.status).toBe(429);
    expect((await body(locked)).error.code).toBe("RATE_LIMITED");
    expect(Number(locked.headers.get("retry-after"))).toBeGreaterThan(0);
  });
});

describe("GET /api/auth/me", () => {
  it("returns the account for a valid session and 401 without one", async () => {
    await createVerifiedAccount("priya@example.com");
    const cookie = await loginAs("priya@example.com");

    const signedIn = await me(getRequest("/api/auth/me", cookie));
    expect(signedIn.status).toBe(200);
    expect((await body(signedIn)).data.user.email).toBe("priya@example.com");
    // A fresh token is not renewed.
    expect(signedIn.headers.get("set-cookie")).toBeNull();

    const anonymous = await me(getRequest("/api/auth/me"));
    expect(anonymous.status).toBe(401);
    expect((await body(anonymous)).error.code).toBe("UNAUTHENTICATED");

    const tampered = await me(getRequest("/api/auth/me", `${cookie}x`));
    expect(tampered.status).toBe(401);
  });

  it("renews a login that is more than a day old", async () => {
    await createVerifiedAccount("priya@example.com");
    const cookie = await loginAs("priya@example.com");
    const before = (await AuthLogin.findOne().lean())!.expiresAt;

    vi.useFakeTimers({
      toFake: ["Date"],
      now: Date.now() + 2 * 24 * 60 * 60 * 1000,
    });
    const response = await me(getRequest("/api/auth/me", cookie));

    expect(response.status).toBe(200);
    const renewed = sessionCookieFrom(response);
    expect(renewed).toBeDefined();
    expect(renewed).not.toBe(cookie);
    const after = (await AuthLogin.findOne().lean())!.expiresAt;
    expect(after.getTime()).toBeGreaterThan(before.getTime());
    expect((await me(getRequest("/api/auth/me", renewed))).status).toBe(200);
  });

  it("rejects a session after 30 idle days", async () => {
    await createVerifiedAccount("priya@example.com");
    const cookie = await loginAs("priya@example.com");

    vi.useFakeTimers({
      toFake: ["Date"],
      now: Date.now() + 31 * 24 * 60 * 60 * 1000,
    });
    expect((await me(getRequest("/api/auth/me", cookie))).status).toBe(401);
  });

  it("rejects a session issued before the account's auth version changed", async () => {
    await createVerifiedAccount("priya@example.com");
    const cookie = await loginAs("priya@example.com");
    await User.updateOne({}, { $inc: { authVersion: 1 } });

    expect((await me(getRequest("/api/auth/me", cookie))).status).toBe(401);
  });
});

describe("POST /api/auth/logout", () => {
  it("revokes the login on the server and deletes the cookie", async () => {
    await createVerifiedAccount("priya@example.com");
    const cookie = await loginAs("priya@example.com");

    const response = await logoutWith(cookie);
    expect(response.status).toBe(204);
    expect(response.headers.get("set-cookie")).toMatch(
      /mmm_session=;.*Max-Age=0/i,
    );
    expect((await AuthLogin.findOne().lean())?.revokedAt).toBeInstanceOf(Date);

    // The copied cookie no longer works, even though it has not expired.
    expect((await me(getRequest("/api/auth/me", cookie))).status).toBe(401);
  });

  it("is a safe 204 when repeated, signed out or given a bad cookie", async () => {
    await createVerifiedAccount("priya@example.com");
    const cookie = await loginAs("priya@example.com");
    await logoutWith(cookie);

    for (const response of [
      await logoutWith(cookie),
      await logoutWith(),
      await logoutWith("mmm_session=not-a-jwt"),
    ]) {
      expect(response.status).toBe(204);
      expect(response.headers.get("set-cookie")).toMatch(/Max-Age=0/i);
    }
  });

  it("signs out only this device", async () => {
    await createVerifiedAccount("priya@example.com");
    const laptop = await loginAs("priya@example.com");
    const phone = await loginAs("priya@example.com");

    await logoutWith(laptop);
    expect((await me(getRequest("/api/auth/me", laptop))).status).toBe(401);
    expect((await me(getRequest("/api/auth/me", phone))).status).toBe(200);
  });

  it("does not renew a revoked login", async () => {
    await createVerifiedAccount("priya@example.com");
    const cookie = await loginAs("priya@example.com");
    await logoutWith(cookie);

    vi.useFakeTimers({
      toFake: ["Date"],
      now: Date.now() + 2 * 24 * 60 * 60 * 1000,
    });
    const response = await me(getRequest("/api/auth/me", cookie));
    expect(response.status).toBe(401);
    expect(sessionCookieFrom(response)).toBeUndefined();
  });

  it("rejects a cross-site logout and keeps the session", async () => {
    await createVerifiedAccount("priya@example.com");
    const cookie = await loginAs("priya@example.com");

    const response = await logoutWith(cookie, "https://evil.example");
    expect(response.status).toBe(403);
    expect((await me(getRequest("/api/auth/me", cookie))).status).toBe(200);
  });
});
