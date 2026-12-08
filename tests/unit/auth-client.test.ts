import { afterEach, describe, expect, it, vi } from "vitest";
import {
  checkResetToken,
  googleStartUrl,
  login,
  register,
  requestPasswordReset,
  resetPassword,
} from "@/features/auth/client/auth-client";

function respond(status: number, body?: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      body === undefined
        ? new Response(null, { status })
        : Response.json(body, { status }),
    ),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

const credentials = { email: "priya@example.com", password: "secret" };

describe("auth client", () => {
  it("posts JSON to the contract path and returns a safe next path", async () => {
    respond(200, { data: { nextPath: "/dashboard" } });
    await expect(login(credentials)).resolves.toEqual({
      ok: true,
      data: { nextPath: "/dashboard" },
    });
    const [path, init] = vi.mocked(fetch).mock.calls[0];
    expect(path).toBe("/api/auth/login");
    expect(init).toMatchObject({ method: "POST", credentials: "same-origin" });
    expect(JSON.parse(String(init?.body))).toEqual(credentials);
  });

  it("never follows an off-site next path", async () => {
    respond(200, { data: { nextPath: "https://evil.example" } });
    const result = await login(credentials);
    expect(result.ok && result.data.nextPath).toBe("/");
  });

  it.each([
    [401, "INVALID_CREDENTIALS"],
    [403, "EMAIL_NOT_VERIFIED"],
    [409, "ACCOUNT_CONFLICT"],
    [429, "RATE_LIMITED"],
    [500, "SERVER_ERROR"],
    [503, "SERVER_ERROR"],
  ])("maps HTTP %i to %s", async (status, code) => {
    respond(status, { error: { code: "SOMETHING_UNKNOWN" } });
    await expect(login(credentials)).resolves.toEqual({
      ok: false,
      error: { code, status },
    });
  });

  it("prefers a known error code from the response body", async () => {
    respond(400, { error: { code: "EMAIL_NOT_VERIFIED" } });
    const result = await login(credentials);
    expect(result.ok ? null : result.error.code).toBe("EMAIL_NOT_VERIFIED");
  });

  it("passes 422 field messages through", async () => {
    respond(422, {
      error: { code: "VALIDATION_ERROR", fields: { email: "Taken." } },
    });
    const result = await register({ ...credentials, fullName: "Priya" });
    expect(result).toEqual({
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        status: 422,
        fields: { email: "Taken." },
      },
    });
  });

  it("reports a missing route as a server error, not success", async () => {
    respond(404);
    const result = await register({ ...credentials, fullName: "Priya" });
    expect(result.ok ? null : result.error.code).toBe("SERVER_ERROR");
  });

  it("treats 404 and 410 as invalid and expired reset links", async () => {
    respond(404);
    expect(await checkResetToken({ token: "t" })).toMatchObject({
      ok: false,
      error: { code: "TOKEN_INVALID" },
    });
    respond(410);
    expect(await resetPassword({ token: "t", password: "p" })).toMatchObject({
      ok: false,
      error: { code: "TOKEN_EXPIRED" },
    });
  });

  it("accepts 202 and 204 replies without a body", async () => {
    respond(202);
    expect(await requestPasswordReset({ email: "priya@example.com" })).toEqual({
      ok: true,
      data: undefined,
    });
    respond(204);
    expect((await resetPassword({ token: "t", password: "p" })).ok).toBe(true);
  });

  it("reads whether registration sent a verification email", async () => {
    const input = { ...credentials, fullName: "Priya" };
    respond(201, { data: { verificationEmail: "skipped" } });
    expect(await register(input)).toEqual({
      ok: true,
      data: { verificationEmail: "skipped" },
    });
    respond(201);
    expect(await register(input)).toEqual({
      ok: true,
      data: { verificationEmail: "sent" },
    });
  });

  it("reports a failed request as a network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    await expect(login(credentials)).resolves.toEqual({
      ok: false,
      error: { code: "NETWORK_ERROR" },
    });
  });

  it("builds the Google start URL for each intent", () => {
    expect(googleStartUrl("register", "popup")).toBe(
      "/api/auth/google/start?intent=register&mode=popup",
    );
    expect(googleStartUrl("login", "redirect", "/onboarding")).toBe(
      "/api/auth/google/start?intent=login&mode=redirect&next=%2Fonboarding",
    );
  });
});
