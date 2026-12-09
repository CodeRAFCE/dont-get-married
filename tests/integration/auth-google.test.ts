import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as callback } from "@/app/api/auth/google/callback/route";
import { GET as start } from "@/app/api/auth/google/start/route";
import { User } from "@/features/auth/models/user";
import type { GoogleProfile } from "@/features/auth/services/google-oauth";
import { registerAccount } from "./helpers/accounts";
import { getRequest, sessionCookieFrom } from "./helpers/requests";
import { setupTestDatabase } from "./helpers/test-database";

// Google itself is never called: the token exchange returns this profile.
const google = vi.hoisted(() => ({
  profile: null as GoogleProfile | null,
}));
vi.mock("@/features/auth/services/google-oauth", () => ({
  googleAuthorizeUrl: (input: { state: string }) =>
    `https://accounts.google.com/o/oauth2/v2/auth?state=${input.state}`,
  fetchGoogleProfile: async () => google.profile,
}));

setupTestDatabase();

const PROFILE: GoogleProfile = {
  subject: "google-sub-1",
  email: "Asha@gmail.com",
  emailVerified: true,
  name: "Asha Rao",
};

beforeEach(() => {
  vi.stubEnv("GOOGLE_CLIENT_ID", "client-id");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "client-secret");
  google.profile = PROFILE;
});

/** Starts sign-in, then returns from Google with the given query. */
async function signIn(
  query: Record<string, string> = {},
  startQuery = "intent=login&mode=redirect",
) {
  const started = await start(
    getRequest(`/api/auth/google/start?${startQuery}`),
  );
  const location = new URL(started.headers.get("location") ?? "");
  const state = location.searchParams.get("state") ?? "";
  const cookie = (started.headers.get("set-cookie") ?? "").match(
    /mmm_oauth=[^;]+/,
  )?.[0];
  const params = new URLSearchParams({ state, code: "code", ...query });
  return callback(getRequest(`/api/auth/google/callback?${params}`, cookie));
}

function redirectOf(response: Response) {
  const url = new URL(response.headers.get("location") ?? "");
  return url.pathname + url.search;
}

describe("Google sign-in", () => {
  it("sends the browser to Google with an encrypted state cookie", async () => {
    const response = await start(
      getRequest("/api/auth/google/start?intent=register&mode=popup"),
    );
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toMatch(
      /^https:\/\/accounts\.google\.com\//,
    );
    expect(response.headers.get("set-cookie")).toMatch(
      /mmm_oauth=.+Path=\/api\/auth\/google.*HttpOnly/i,
    );
  });

  it("creates a verified account without a password for a new identity", async () => {
    const response = await signIn();

    expect(response.status).toBe(303);
    expect(redirectOf(response)).toBe("/onboarding");
    expect(sessionCookieFrom(response)).toBeDefined();
    const user = await User.findOne().lean();
    expect(user).toMatchObject({
      fullName: "Asha Rao",
      emailNormalized: "asha@gmail.com",
      googleSubject: "google-sub-1",
    });
    expect(user?.emailVerifiedAt).toBeInstanceOf(Date);
    expect(user?.passwordHash).toBeUndefined();
  });

  it("signs the same identity back in without a second account", async () => {
    await signIn();
    const again = await signIn({}, "intent=register&mode=redirect");
    expect(redirectOf(again)).toBe("/onboarding");
    expect(await User.countDocuments()).toBe(1);
  });

  it("links Google to a verified password account and keeps its password", async () => {
    await registerAccount("asha@gmail.com");
    await User.updateOne(
      {},
      { $set: { emailVerifiedAt: new Date(), mailboxConfirmed: true } },
    );
    const before = await User.findOne().lean();

    const response = await signIn();
    expect(redirectOf(response)).toBe("/onboarding");
    expect(sessionCookieFrom(response)).toBeDefined();
    const user = await User.findOne().lean();
    expect(await User.countDocuments()).toBe(1);
    expect(user?.googleSubject).toBe("google-sub-1");
    expect(user?.passwordHash).toBe(before?.passwordHash);
    expect(user?.authVersion).toBe(before?.authVersion);
  });

  it("links an unverified password account but drops its password", async () => {
    await registerAccount("asha@gmail.com");
    const before = await User.findOne().lean();

    const response = await signIn();
    expect(redirectOf(response)).toBe("/onboarding");
    const user = await User.findOne().lean();
    expect(user?.googleSubject).toBe("google-sub-1");
    expect(user?.emailVerifiedAt).toBeInstanceOf(Date);
    expect(user?.passwordHash).toBeUndefined();
    expect(user?.authVersion).toBe((before?.authVersion ?? 0) + 1);
  });

  it("refuses an email linked to a different Google account", async () => {
    await signIn();
    google.profile = { ...PROFILE, subject: "google-sub-2" };
    const response = await signIn();
    expect(redirectOf(response)).toBe("/login?google=account-exists");
    expect(sessionCookieFrom(response)).toBeUndefined();
    expect((await User.findOne().lean())?.googleSubject).toBe("google-sub-1");
  });

  it("reports a cancelled consent screen to the starting page", async () => {
    const response = await signIn(
      { error: "access_denied" },
      "intent=register&mode=redirect",
    );
    expect(redirectOf(response)).toBe("/register?google=cancelled");
  });

  it("fails on a missing or mismatched state and unverified emails", async () => {
    const forged = await callback(
      getRequest("/api/auth/google/callback?state=x&code=code"),
    );
    expect(redirectOf(forged)).toBe("/login?google=failed");

    google.profile = { ...PROFILE, emailVerified: false };
    expect(redirectOf(await signIn())).toBe("/login?google=failed");
    expect(await User.countDocuments()).toBe(0);
  });

  it("refuses a disabled account", async () => {
    await signIn();
    await User.updateOne({}, { $set: { status: "disabled" } });
    expect(redirectOf(await signIn())).toBe("/login?google=failed");
  });

  it("answers a popup with a page that reports back and closes", async () => {
    const response = await signIn({}, "intent=login&mode=popup");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toMatch(/text\/html/);
    const html = await response.text();
    expect(html).toContain('"status":"success"');
    expect(html).toContain("BroadcastChannel");
    expect(sessionCookieFrom(response)).toBeDefined();
  });

  it("returns to a safe next page only", async () => {
    const ok = await signIn(
      {},
      "intent=login&mode=redirect&next=%2Fonboarding%3Fx%3D1",
    );
    expect(redirectOf(ok)).toBe("/onboarding?x=1");
    const unsafe = await signIn(
      {},
      "intent=login&mode=redirect&next=%2F%2Fevil.com",
    );
    expect(redirectOf(unsafe)).toBe("/onboarding");
  });
});
