import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SignJWT } from "jose";
import { z } from "zod";
import {
  resetPasswordRequestSchema,
  tokenSchema,
} from "@/features/auth/api-schemas";
import { normalizeEmail } from "@/features/auth/models/user";
import { getAuthConfig } from "@/lib/auth/config";
import { JWT_AUDIENCE, JWT_ISSUER } from "@/lib/auth/constants";
import { signSessionToken, verifySessionToken } from "@/lib/auth/jwt";
import { assertSameOrigin, assertSameOriginJson } from "@/lib/auth/origin";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { generateToken, hashToken } from "@/lib/auth/tokens";
import { escapeHtml } from "@/lib/email/escape-html";
import { parseJsonBody } from "@/lib/http/parse-json";
import { ApiError } from "@/lib/http/responses";

vi.mock("server-only", () => ({}));

const SECRET = "unit-test-secret-that-is-at-least-32-chars";
const ORIGIN = "http://127.0.0.1:3000";

beforeEach(() => {
  vi.stubEnv("JWT_SECRET", SECRET);
  vi.stubEnv("APP_BASE_URL", ORIGIN);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

function request(headers: Record<string, string>, body = "{}") {
  return new Request(`${ORIGIN}/api/auth/login`, {
    method: "POST",
    headers,
    body,
  });
}

function caught(run: () => unknown) {
  try {
    run();
  } catch (error) {
    return error as ApiError;
  }
  throw new Error("Expected an ApiError");
}

describe("auth config", () => {
  it("rejects a short secret and a non-http base URL", () => {
    vi.stubEnv("JWT_SECRET", "short");
    vi.stubEnv("APP_BASE_URL", "ftp://example.com");
    expect(() => getAuthConfig()).toThrow(
      "Check auth configuration: JWT_SECRET, APP_BASE_URL.",
    );
  });

  it("uses Secure cookies only over HTTPS", () => {
    expect(getAuthConfig().secureCookies).toBe(false);
    vi.stubEnv("APP_BASE_URL", "https://makemymarriage.com/");
    expect(getAuthConfig()).toMatchObject({
      secureCookies: true,
      appOrigin: "https://makemymarriage.com",
      appBaseUrl: "https://makemymarriage.com",
    });
  });
});

describe("session JWT", () => {
  it("round-trips the identity claims", async () => {
    const { token, expiresAt } = await signSessionToken({
      userId: "000000000000000000000002",
      loginId: "login-1",
      authVersion: 3,
    });
    const claims = await verifySessionToken(token);

    expect(claims).toMatchObject({
      sub: "000000000000000000000002",
      jti: "login-1",
      ver: 3,
    });
    expect(claims!.exp - claims!.iat).toBe(30 * 24 * 60 * 60);
    expect(expiresAt.getTime()).toBe(claims!.exp * 1000);
  });

  it("rejects tampered, expired and foreign tokens", async () => {
    const { token } = await signSessionToken({
      userId: "u",
      loginId: "l",
      authVersion: 0,
    });
    const tampered = `${token.slice(0, -2)}xx`;
    const expired = (
      await signSessionToken({
        userId: "u",
        loginId: "l",
        authVersion: 0,
        issuedAt: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000),
      })
    ).token;
    const key = new TextEncoder().encode(SECRET);
    const sign = (issuer: string, audience: string) =>
      new SignJWT({ ver: 0 })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject("u")
        .setJti("l")
        .setIssuer(issuer)
        .setAudience(audience)
        .setIssuedAt()
        .setExpirationTime("1h")
        .sign(key);

    expect(await verifySessionToken(tampered)).toBeNull();
    expect(await verifySessionToken(expired)).toBeNull();
    expect(
      await verifySessionToken(await sign("other", JWT_AUDIENCE)),
    ).toBeNull();
    expect(
      await verifySessionToken(await sign(JWT_ISSUER, "other")),
    ).toBeNull();
    expect(await verifySessionToken("not-a-jwt")).toBeNull();

    vi.stubEnv("JWT_SECRET", "a-different-secret-that-is-32-characters");
    expect(await verifySessionToken(token)).toBeNull();
  });
});

describe("passwords and tokens", () => {
  it("hashes with Argon2id and verifies only the right password", async () => {
    const hash = await hashPassword("Mehendi2027");
    expect(hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(await verifyPassword(hash, "Mehendi2027")).toBe(true);
    expect(await verifyPassword(hash, "mehendi2027")).toBe(false);
    expect(await verifyPassword("not-a-hash", "Mehendi2027")).toBe(false);
  });

  it("generates unique 43-character tokens and hashes them", () => {
    const token = generateToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(generateToken()).not.toBe(token);
    expect(hashToken(token)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashToken(token)).toBe(hashToken(token));
  });

  it("normalizes email by trimming and lowercasing only", () => {
    expect(normalizeEmail("  Priya.Sharma+wedding@Gmail.COM ")).toBe(
      "priya.sharma+wedding@gmail.com",
    );
  });
});

describe("origin guard", () => {
  it("accepts same-origin JSON", () => {
    expect(() =>
      assertSameOriginJson(
        request({
          origin: ORIGIN,
          "content-type": "application/json; charset=utf-8",
        }),
      ),
    ).not.toThrow();
  });

  it("rejects other origins, a missing origin and non-JSON bodies", () => {
    expect(
      caught(() =>
        assertSameOriginJson(
          request({
            origin: "https://evil.example",
            "content-type": "application/json",
          }),
        ),
      ),
    ).toMatchObject({ status: 403, code: "ORIGIN_REJECTED" });
    expect(caught(() => assertSameOrigin(request({})))).toMatchObject({
      status: 403,
    });
    expect(
      caught(() =>
        assertSameOriginJson(
          request({ origin: ORIGIN, "content-type": "text/plain" }),
        ),
      ),
    ).toMatchObject({ status: 415, code: "UNSUPPORTED_MEDIA_TYPE" });
  });
});

describe("request parsing", () => {
  const schema = z.object({
    name: z.string().min(1, { error: "Name needed." }),
  });
  const post = (body: string) =>
    new Request(`${ORIGIN}/x`, {
      method: "POST",
      body,
      headers: { "content-type": "application/json" },
    });

  it("returns parsed data", async () => {
    await expect(
      parseJsonBody(post('{"name":"Priya"}'), schema),
    ).resolves.toEqual({
      name: "Priya",
    });
  });

  it("maps malformed JSON to 400 and invalid fields to 422", async () => {
    await expect(parseJsonBody(post("{"), schema)).rejects.toMatchObject({
      status: 400,
      code: "INVALID_JSON",
    });
    await expect(parseJsonBody(post("[]"), schema)).rejects.toMatchObject({
      status: 400,
    });
    await expect(parseJsonBody(post("{}"), schema)).rejects.toMatchObject({
      status: 422,
      code: "VALIDATION_ERROR",
      options: { fields: { name: expect.any(String) } },
    });
  });

  it("rejects bodies over 16 KiB", async () => {
    await expect(
      parseJsonBody(post(JSON.stringify({ name: "x".repeat(17_000) })), schema),
    ).rejects.toMatchObject({ status: 413 });
  });
});

describe("auth API schemas", () => {
  it("accepts emailed tokens and rejects other shapes", () => {
    expect(tokenSchema.safeParse({ token: generateToken() }).success).toBe(
      true,
    );
    expect(tokenSchema.safeParse({ token: "short" }).success).toBe(false);
    expect(
      tokenSchema.safeParse({ token: "has spaces in it and more text" })
        .success,
    ).toBe(false);
    expect(tokenSchema.safeParse({}).success).toBe(false);
  });

  it.each([
    ["Abcdef1", false],
    ["Abcdefg1", true],
    [`A1${"b".repeat(62)}`, true],
    [`A1${"b".repeat(63)}`, false],
    ["onlyletters", false],
    ["12345678", false],
  ])("applies the password rule to %s", (password, ok) => {
    const result = resetPasswordRequestSchema.safeParse({
      token: generateToken(),
      password,
    });
    expect(result.success).toBe(ok);
  });
});

describe("email HTML", () => {
  it("escapes user-supplied names", () => {
    expect(escapeHtml(`<b>"Priya" & 'Rahul'</b>`)).toBe(
      "&lt;b&gt;&quot;Priya&quot; &amp; &#39;Rahul&#39;&lt;/b&gt;",
    );
  });
});
