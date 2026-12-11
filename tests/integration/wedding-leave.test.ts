import { describe, expect, it, vi } from "vitest";
import { GET as me } from "@/app/api/auth/me/route";
import { ActivityLog } from "@/features/activity/models/activity-log";
import { User } from "@/features/auth/models/user";
import { Wedding } from "@/features/wedding/models/wedding";
import { WeddingMember } from "@/features/wedding/models/wedding-member";
import { latestTokenFor } from "./helpers/email-outbox";
import { body, getRequest } from "./helpers/requests";
import { setupTestDatabase } from "./helpers/test-database";
import {
  accept,
  invite,
  leave,
  membershipIdOf,
  signedInAccount,
  signedInAdmin,
  signedInManager,
  updateWedding,
} from "./helpers/weddings";

vi.mock("@/features/wedding/constants", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/wedding/constants")>()),
  ORGANIZER_INVITATIONS_AVAILABLE: true,
}));
setupTestDatabase();

async function confirmLeave(cookie: string, email: string) {
  return leave(cookie, {
    confirm: true,
    membershipId: await membershipIdOf(email),
  });
}

/** Rahul's wedding with Priya as a second admin, through a real invitation. */
async function twoAdmins() {
  const rahul = await signedInAdmin("rahul@example.com");
  await invite(rahul, "priya@example.com", "admin");
  const token = latestTokenFor("priya@example.com");
  const priya = await signedInAccount("priya@example.com");
  expect((await accept(priya, { token, confirm: true })).status).toBe(200);
  return { rahul, priya };
}

async function isMember(email: string) {
  const user = await User.findOne({ emailNormalized: email }).lean();
  return (await WeddingMember.exists({ userId: user!._id })) !== null;
}

describe("POST /api/wedding/leave", () => {
  it("lets a manager leave and keeps the wedding", async () => {
    await signedInAdmin("rahul@example.com");
    const mum = await signedInManager("mum@example.com", "rahul@example.com");
    const before = (await Wedding.findOne().lean())!;
    const memberId = await membershipIdOf("mum@example.com");

    const response = await confirmLeave(mum, "mum@example.com");
    expect(response.status).toBe(204);
    expect(response.headers.get("cache-control")).toBe("no-store");

    expect(await isMember("mum@example.com")).toBe(false);
    expect(await isMember("rahul@example.com")).toBe(true);
    const after = (await Wedding.findOne().lean())!;
    expect(after.status).toBe("active");
    expect(after.membershipRevision).toBe(before.membershipRevision + 1);
    expect(after.removalImpactRevision).toBe(before.removalImpactRevision + 1);

    const activity = await ActivityLog.findOne({ action: "left" }).lean();
    expect(activity).toMatchObject({
      module: "organizers",
      entityType: "weddingMember",
      actorRole: "manager",
      description: "Left the wedding as manager",
    });
    expect(activity?.entityId.toString()).toBe(memberId);
  });

  it("lets an admin leave while another admin remains, the creator included", async () => {
    const { rahul } = await twoAdmins();

    expect((await confirmLeave(rahul, "rahul@example.com")).status).toBe(204);
    expect(await isMember("rahul@example.com")).toBe(false);
    expect(await isMember("priya@example.com")).toBe(true);
    expect((await Wedding.findOne().lean())?.status).toBe("active");
  });

  it("refuses the sole organizer", async () => {
    const rahul = await signedInAdmin("rahul@example.com");

    const response = await confirmLeave(rahul, "rahul@example.com");
    expect(response.status).toBe(409);
    expect((await body(response)).error.code).toBe("LAST_ADMIN");
    expect(await isMember("rahul@example.com")).toBe(true);
    expect(await ActivityLog.countDocuments({ action: "left" })).toBe(0);
  });

  it("refuses the only admin of a wedding with managers", async () => {
    const rahul = await signedInAdmin("rahul@example.com");
    await signedInManager("mum@example.com", "rahul@example.com");
    const before = (await Wedding.findOne().lean())!;

    const response = await confirmLeave(rahul, "rahul@example.com");
    expect(response.status).toBe(409);
    expect((await body(response)).error.code).toBe("LAST_ADMIN");
    expect(await isMember("rahul@example.com")).toBe(true);
    // The aborted transaction leaves no trace.
    const after = (await Wedding.findOne().lean())!;
    expect(after.membershipRevision).toBe(before.membershipRevision);
  });

  it("lets only one of two admins leaving at once go", async () => {
    const { rahul, priya } = await twoAdmins();
    const [rahulId, priyaId] = await Promise.all([
      membershipIdOf("rahul@example.com"),
      membershipIdOf("priya@example.com"),
    ]);

    const responses = await Promise.all([
      leave(rahul, { confirm: true, membershipId: rahulId }),
      leave(priya, { confirm: true, membershipId: priyaId }),
    ]);
    const statuses = responses.map((response) => response.status).sort();
    expect(statuses).toEqual([204, 409]);
    const refused = responses.find((response) => response.status === 409)!;
    expect((await body(refused)).error.code).toBe("LAST_ADMIN");

    expect(await WeddingMember.countDocuments({ role: "admin" })).toBe(1);
    expect(await ActivityLog.countDocuments({ action: "left" })).toBe(1);
  });

  it("refuses a membership id that isn't the caller's current one", async () => {
    const { rahul } = await twoAdmins();
    const priyaId = await membershipIdOf("priya@example.com");

    const response = await leave(rahul, {
      confirm: true,
      membershipId: priyaId,
    });
    expect(response.status).toBe(409);
    expect((await body(response)).error.code).toBe("MEMBERSHIP_CHANGED");
    expect(await isMember("priya@example.com")).toBe(true);
    expect(await isMember("rahul@example.com")).toBe(true);
  });

  it("refuses a stale membership id after leaving and rejoining", async () => {
    const rahul = await signedInAdmin("rahul@example.com");
    await invite(rahul, "mum@example.com", "manager");
    // Read the link before signing up, which sends its own email.
    const firstToken = latestTokenFor("mum@example.com");
    const mum = await signedInAccount("mum@example.com");
    expect(
      (await accept(mum, { token: firstToken, confirm: true })).status,
    ).toBe(200);
    const oldId = await membershipIdOf("mum@example.com");
    expect(
      (await leave(mum, { confirm: true, membershipId: oldId })).status,
    ).toBe(204);

    await invite(rahul, "mum@example.com", "manager");
    const secondToken = latestTokenFor("mum@example.com");
    expect(
      (await accept(mum, { token: secondToken, confirm: true })).status,
    ).toBe(200);

    const response = await leave(mum, { confirm: true, membershipId: oldId });
    expect(response.status).toBe(409);
    expect((await body(response)).error.code).toBe("MEMBERSHIP_CHANGED");
    expect(await isMember("mum@example.com")).toBe(true);
  });

  it("validates the confirmation and the membership id", async () => {
    const { rahul } = await twoAdmins();
    const membershipId = await membershipIdOf("rahul@example.com");

    for (const payload of [
      { membershipId },
      { confirm: false, membershipId },
      { confirm: true },
      { confirm: true, membershipId: "not-an-id" },
      { confirm: true, membershipId, weddingId: membershipId },
    ]) {
      const response = await leave(rahul, payload);
      expect(response.status).toBe(422);
      expect((await body(response)).error.code).toBe("VALIDATION_ERROR");
    }
    expect(await isMember("rahul@example.com")).toBe(true);
  });

  it("requires a session, a wedding and the app's origin", async () => {
    const membershipId = "0".repeat(24);
    expect(
      (await leave(undefined, { confirm: true, membershipId })).status,
    ).toBe(401);

    const loner = await signedInAccount("loner@example.com");
    const missing = await leave(loner, { confirm: true, membershipId });
    expect(missing.status).toBe(404);
    expect((await body(missing)).error.code).toBe("NO_WEDDING");

    const { rahul } = await twoAdmins();
    const crossSite = await leave(
      rahul,
      {
        confirm: true,
        membershipId: await membershipIdOf("rahul@example.com"),
      },
      { origin: "https://evil.example" },
    );
    expect(crossSite.status).toBe(403);
    expect((await body(crossSite)).error.code).toBe("ORIGIN_REJECTED");
    expect(await isMember("rahul@example.com")).toBe(true);
  });

  it("ends access immediately and allows joining again only by a new invitation", async () => {
    const { rahul, priya } = await twoAdmins();
    const usedToken = latestTokenFor("priya@example.com");
    expect((await confirmLeave(priya, "priya@example.com")).status).toBe(204);

    const account = await me(getRequest("/api/auth/me", priya));
    expect((await body(account)).data).toMatchObject({
      membership: null,
      nextPath: "/onboarding",
    });
    expect((await updateWedding(priya, { title: "Mine" })).status).toBe(404);

    const reuse = await accept(priya, { token: usedToken, confirm: true });
    expect(reuse.status).toBe(404);

    await invite(rahul, "priya@example.com", "admin");
    const fresh = latestTokenFor("priya@example.com");
    expect((await accept(priya, { token: fresh, confirm: true })).status).toBe(
      200,
    );
    expect(await isMember("priya@example.com")).toBe(true);
  });
});
