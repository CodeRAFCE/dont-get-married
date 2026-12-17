import { describe, expect, it } from "vitest";
import { GET as me } from "@/app/api/auth/me/route";
import { ActivityLog } from "@/features/activity/models/activity-log";
import { User } from "@/features/auth/models/user";
import { resolveSessionToken } from "@/features/auth/services/session";
import { loadDashboard } from "@/features/dashboard/services/load-dashboard";
import { Wedding } from "@/features/wedding/models/wedding";
import { WeddingMember } from "@/features/wedding/models/wedding-member";
import { addYears, todayInTimeZone } from "@/lib/dates";
import { createVerifiedAccount, loginAs } from "./helpers/accounts";
import { body, getRequest, jsonRequest } from "./helpers/requests";
import { setupTestDatabase } from "./helpers/test-database";
import {
  createWedding,
  signedInAccount,
  signedInAdmin,
  signedInManager,
  updateWedding,
  WEDDING_DATE,
} from "./helpers/weddings";
import { POST as createRoute } from "@/app/api/wedding/route";

setupTestDatabase();

describe("POST /api/wedding", () => {
  it("creates the wedding, makes the caller its admin and records it", async () => {
    const cookie = await signedInAccount("rahul@example.com");
    const response = await createWedding(cookie, {
      location: "Bengaluru, Karnataka",
      description: "A small celebration",
    });

    expect(response.status).toBe(201);
    const { data } = await body(response);
    expect(data).toMatchObject({
      id: expect.any(String),
      partnerOneName: "Rahul",
      partnerTwoName: "Priya",
      title: "Rahul & Priya’s Wedding",
      weddingDate: WEDDING_DATE,
      timezone: "Asia/Kolkata",
      location: "Bengaluru, Karnataka",
      description: "A small celebration",
      status: "active",
      membership: { weddingId: data.id, role: "admin" },
      nextPath: "/dashboard",
    });

    const member = await WeddingMember.findOne().lean();
    expect(member?.role).toBe("admin");
    expect(member?.weddingId.toString()).toBe(data.id);
    const log = await ActivityLog.findOne().lean();
    expect(log).toMatchObject({
      actorType: "organizer",
      actorRole: "admin",
      module: "wedding",
      action: "created",
    });
    expect(log?.weddingId.toString()).toBe(data.id);
  });

  it("keeps a custom title and defaults the time zone", async () => {
    const cookie = await signedInAccount("rahul@example.com");
    const response = await createRoute(
      jsonRequest(
        "/api/wedding",
        {
          partnerOneName: "Rahul",
          partnerTwoName: "Priya",
          weddingDate: WEDDING_DATE,
          title: "Rahul weds Priya",
        },
        { cookie },
      ),
    );
    expect((await body(response)).data).toMatchObject({
      title: "Rahul weds Priya",
      timezone: "Asia/Kolkata",
      location: null,
      description: null,
    });
  });

  it("rejects a second wedding for the same account", async () => {
    const cookie = await signedInAccount("rahul@example.com");
    expect((await createWedding(cookie)).status).toBe(201);

    const second = await createWedding(cookie, { partnerOneName: "Other" });
    expect(second.status).toBe(409);
    expect((await body(second)).error.code).toBe("ALREADY_WEDDING_MEMBER");
    expect(await Wedding.countDocuments()).toBe(1);
    expect(await WeddingMember.countDocuments()).toBe(1);
  });

  it("creates at most one wedding when requests arrive together", async () => {
    const cookie = await signedInAccount("rahul@example.com");
    const results = await Promise.all([
      createWedding(cookie),
      createWedding(cookie),
      createWedding(cookie),
    ]);

    expect(results.map((item) => item.status).sort()).toEqual([201, 409, 409]);
    expect(await Wedding.countDocuments()).toBe(1);
    expect(await WeddingMember.countDocuments()).toBe(1);
    expect(await ActivityLog.countDocuments()).toBe(1);
  });

  it("keeps two families' weddings separate", async () => {
    const first = await signedInAdmin("rahul@example.com");
    const second = await signedInAdmin("anita@example.com");
    expect(first).not.toBe(second);
    expect(await Wedding.countDocuments()).toBe(2);
    expect(await WeddingMember.countDocuments()).toBe(2);
  });

  it("returns 422 with a message for each invalid field", async () => {
    const cookie = await signedInAccount("rahul@example.com");
    const response = await createWedding(cookie, {
      partnerOneName: "  ",
      partnerTwoName: "x".repeat(81),
      weddingDate: "2027-02-30",
      timezone: "Mars/Olympus",
    });

    expect(response.status).toBe(422);
    const { error } = await body(response);
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(Object.keys(error.fields).sort()).toEqual([
      "partnerOneName",
      "partnerTwoName",
      "timezone",
      "weddingDate",
    ]);
    expect(await Wedding.countDocuments()).toBe(0);
  });

  it("limits the date to today onwards and five years ahead", async () => {
    const cookie = await signedInAccount("rahul@example.com");
    const today = todayInTimeZone("Asia/Kolkata");

    const past = await createWedding(cookie, {
      weddingDate: addYears(today, -1),
    });
    expect(past.status).toBe(422);
    expect((await body(past)).error.fields.weddingDate).toMatch(/today/);

    const far = await createWedding(cookie, {
      weddingDate: addYears(today, 6),
    });
    expect(far.status).toBe(422);
    expect((await body(far)).error.fields.weddingDate).toMatch(/five years/);

    expect((await createWedding(cookie, { weddingDate: today })).status).toBe(
      201,
    );
  });

  it("rejects fields the API does not accept", async () => {
    const cookie = await signedInAccount("rahul@example.com");
    for (const extra of [{ status: "archived" }, { coverAssetId: "abc" }]) {
      const response = await createWedding(cookie, extra);
      expect(response.status).toBe(422);
    }
    expect(await Wedding.countDocuments()).toBe(0);
  });

  it("needs a session, a same-origin JSON request and a verified email", async () => {
    expect((await createWedding(undefined)).status).toBe(401);

    const cookie = await signedInAccount("rahul@example.com");
    const crossSite = await createRoute(
      jsonRequest(
        "/api/wedding",
        {},
        { cookie, origin: "https://evil.example" },
      ),
    );
    expect(crossSite.status).toBe(403);

    await User.updateOne({}, { $unset: { emailVerifiedAt: 1 } });
    const unverified = await createWedding(cookie);
    expect(unverified.status).toBe(401);
    expect((await body(unverified)).error.code).toBe("UNAUTHENTICATED");
    expect(await Wedding.countDocuments()).toBe(0);
  });
});

describe("PATCH /api/wedding", () => {
  it("updates only the supplied fields and records the change", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    const response = await updateWedding(cookie, {
      title: "Rahul weds Priya",
      location: "Jaipur",
    });

    expect(response.status).toBe(200);
    expect((await body(response)).data).toMatchObject({
      title: "Rahul weds Priya",
      location: "Jaipur",
      partnerOneName: "Rahul",
      weddingDate: WEDDING_DATE,
    });
    expect(await ActivityLog.countDocuments({ action: "updated" })).toBe(1);
  });

  it("clears the location and description with null", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await updateWedding(cookie, { location: "Jaipur", description: "Hello" });
    const response = await updateWedding(cookie, {
      location: null,
      description: null,
    });

    expect((await body(response)).data).toMatchObject({
      location: null,
      description: null,
    });
  });

  it("uses the couple's names again when the title is emptied", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await updateWedding(cookie, { title: "Custom" });
    const response = await updateWedding(cookie, {
      title: "",
      partnerOneName: "Aarav",
    });
    expect((await body(response)).data.title).toBe("Aarav & Priya’s Wedding");
  });

  it("changes and records nothing when the same values are saved again", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    const response = await updateWedding(cookie, {
      partnerOneName: "Rahul",
      weddingDate: WEDDING_DATE,
    });

    expect(response.status).toBe(200);
    expect(await ActivityLog.countDocuments({ action: "updated" })).toBe(0);
  });

  it("applies the date rules to a new date", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    const response = await updateWedding(cookie, {
      weddingDate: addYears(todayInTimeZone("Asia/Kolkata"), -1),
    });
    expect(response.status).toBe(422);
    expect((await body(response)).error.fields.weddingDate).toBeDefined();
  });

  it("does not accept a cover yet", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    const response = await updateWedding(cookie, { coverAssetId: null });
    expect(response.status).toBe(422);
    expect((await body(response)).error.fields.coverAssetId).toBeDefined();
  });

  it("is for admins of an existing wedding only", async () => {
    await signedInAdmin("rahul@example.com");
    const manager = await signedInManager(
      "anita@example.com",
      "rahul@example.com",
    );
    const forbidden = await updateWedding(manager, { title: "Hacked" });
    expect(forbidden.status).toBe(403);
    expect((await body(forbidden)).error.code).toBe("FORBIDDEN");
    expect((await Wedding.findOne().lean())?.title).not.toBe("Hacked");

    const noWedding = await signedInAccount("meera@example.com");
    const missing = await updateWedding(noWedding, { title: "x" });
    expect(missing.status).toBe(404);
    expect((await body(missing)).error.code).toBe("NO_WEDDING");

    expect((await updateWedding(undefined, { title: "x" })).status).toBe(401);
  });
});

describe("account context and dashboard", () => {
  it("sends a member to the dashboard from login and /api/auth/me", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    const weddingId = (await Wedding.findOne().lean())!._id.toString();
    const memberId = (await WeddingMember.findOne().lean())!._id.toString();

    const response = await me(getRequest("/api/auth/me", cookie));
    expect((await body(response)).data).toMatchObject({
      membership: { id: memberId, weddingId, role: "admin" },
      nextPath: "/dashboard",
    });

    // A fresh sign-in reads the same membership.
    const again = await loginAs("rahul@example.com");
    const next = await me(getRequest("/api/auth/me", again));
    expect((await body(next)).data.nextPath).toBe("/dashboard");
  });

  it("keeps sending an account without a wedding to onboarding", async () => {
    const cookie = await signedInAccount("rahul@example.com");
    const response = await me(getRequest("/api/auth/me", cookie));
    expect((await body(response)).data).toMatchObject({
      membership: null,
      nextPath: "/onboarding",
    });
  });

  it("loads the dashboard from the caller's own wedding", async () => {
    const adminCookie = await signedInAdmin("rahul@example.com");
    await createVerifiedAccount("anita@example.com");
    const anitaCookie = await loginAs("anita@example.com");
    await createWedding(anitaCookie, { partnerOneName: "Anita" });

    const session = await resolveSessionToken(
      adminCookie.replace("mmm_session=", ""),
    );
    const result = await loadDashboard(session!);
    expect(result.status).toBe("ready");
    if (result.status !== "ready") return;
    expect(result.view.wedding).toMatchObject({
      partnerOneName: "Rahul",
      partnerTwoName: "Priya",
      weddingDate: WEDDING_DATE,
      timezone: "Asia/Kolkata",
    });
    expect(result.view.me).toMatchObject({ role: "admin" });
    expect(result.view.activeEventCount).toBe(0);
  });

  it("has no dashboard for an account without a wedding", async () => {
    const cookie = await signedInAccount("rahul@example.com");
    const session = await resolveSessionToken(
      cookie.replace("mmm_session=", ""),
    );
    expect(await loadDashboard(session!)).toEqual({ status: "no-wedding" });
  });
});
