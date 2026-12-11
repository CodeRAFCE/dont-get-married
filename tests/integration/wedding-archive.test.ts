import { describe, expect, it, vi } from "vitest";
import { ActivityLog } from "@/features/activity/models/activity-log";
import { OrganizerInvite } from "@/features/wedding/models/organizer-invite";
import { Wedding } from "@/features/wedding/models/wedding";
import { WeddingMember } from "@/features/wedding/models/wedding-member";
import { latestTokenFor } from "./helpers/email-outbox";
import { body } from "./helpers/requests";
import { setupTestDatabase } from "./helpers/test-database";
import {
  accept,
  archive,
  createWedding,
  invite,
  leave,
  listInvitations,
  membershipIdOf,
  preview,
  removalImpact,
  reviewedRevision,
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

/** Rahul's wedding with Priya as a second admin, through a real invitation. */
async function twoAdmins() {
  const rahul = await signedInAdmin("rahul@example.com");
  await invite(rahul, "priya@example.com", "admin");
  const token = latestTokenFor("priya@example.com");
  const priya = await signedInAccount("priya@example.com");
  expect((await accept(priya, { token, confirm: true })).status).toBe(200);
  return { rahul, priya };
}

async function expectStale(response: Response) {
  expect(response.status).toBe(409);
  expect((await body(response)).error.code).toBe("REMOVAL_REVIEW_STALE");
  expect((await Wedding.findOne().lean())?.status).toBe("active");
}

describe("GET /api/wedding/removal-impact", () => {
  it("gives an admin the counts and a revision, without changing anything", async () => {
    const rahul = await signedInAdmin("rahul@example.com");
    await signedInManager("mum@example.com", "rahul@example.com");
    const before = (await Wedding.findOne().lean())!;

    const response = await removalImpact(rahul);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const { data } = await body(response);
    expect(data).toEqual({
      memberCount: 2,
      eventCount: 0,
      revision: expect.any(String),
    });

    const after = (await Wedding.findOne().lean())!;
    expect(after.removalImpactRevision).toBe(before.removalImpactRevision);
    expect(await reviewedRevision(rahul)).toBe(data.revision);
  });

  it("is admin only and needs a wedding and a session", async () => {
    await signedInAdmin("rahul@example.com");
    const mum = await signedInManager("mum@example.com", "rahul@example.com");
    const asManager = await removalImpact(mum);
    expect(asManager.status).toBe(403);
    expect((await body(asManager)).error.code).toBe("FORBIDDEN");

    const loner = await signedInAccount("loner@example.com");
    const missing = await removalImpact(loner);
    expect(missing.status).toBe(404);
    expect((await body(missing)).error.code).toBe("NO_WEDDING");

    expect((await removalImpact(undefined)).status).toBe(401);
  });
});

describe("POST /api/wedding/archive", () => {
  it("removes the wedding, releases everyone and keeps the records", async () => {
    const { rahul } = await twoAdmins();
    await signedInManager("mum@example.com", "rahul@example.com");
    await invite(rahul, "uncle@example.com", "manager");
    const weddingId = (await Wedding.findOne().lean())!._id;

    const response = await archive(rahul, {
      confirm: true,
      revision: await reviewedRevision(rahul),
    });
    expect(response.status).toBe(204);
    expect(response.headers.get("cache-control")).toBe("no-store");

    const wedding = (await Wedding.findById(weddingId).lean())!;
    expect(wedding.status).toBe("archived");
    expect(wedding.archivedAt).toBeInstanceOf(Date);
    expect(await WeddingMember.countDocuments({ weddingId })).toBe(0);

    const activity = await ActivityLog.findOne({ action: "archived" }).lean();
    expect(activity).toMatchObject({
      module: "wedding",
      entityType: "wedding",
      actorRole: "admin",
    });
    // History and invitations stay.
    expect(await ActivityLog.countDocuments({ action: "joined" })).toBe(1);
    expect(await OrganizerInvite.countDocuments({ weddingId })).toBe(2);
  });

  it("is refused to a manager", async () => {
    const rahul = await signedInAdmin("rahul@example.com");
    const mum = await signedInManager("mum@example.com", "rahul@example.com");
    const revision = await reviewedRevision(rahul);

    const response = await archive(mum, { confirm: true, revision });
    expect(response.status).toBe(403);
    expect((await body(response)).error.code).toBe("FORBIDDEN");
    expect((await Wedding.findOne().lean())?.status).toBe("active");
    expect(await WeddingMember.countDocuments()).toBe(2);
  });

  it("goes stale when someone joins after the review", async () => {
    const rahul = await signedInAdmin("rahul@example.com");
    await invite(rahul, "priya@example.com", "admin");
    const token = latestTokenFor("priya@example.com");
    const revision = await reviewedRevision(rahul);

    const priya = await signedInAccount("priya@example.com");
    expect((await accept(priya, { token, confirm: true })).status).toBe(200);

    await expectStale(await archive(rahul, { confirm: true, revision }));
    expect(await WeddingMember.countDocuments()).toBe(2);

    // A fresh review goes through.
    const fresh = await reviewedRevision(rahul);
    expect(
      (await archive(rahul, { confirm: true, revision: fresh })).status,
    ).toBe(204);
  });

  it("goes stale when someone leaves after the review", async () => {
    const rahul = await signedInAdmin("rahul@example.com");
    const mum = await signedInManager("mum@example.com", "rahul@example.com");
    const revision = await reviewedRevision(rahul);

    const left = await leave(mum, {
      confirm: true,
      membershipId: await membershipIdOf("mum@example.com"),
    });
    expect(left.status).toBe(204);

    await expectStale(await archive(rahul, { confirm: true, revision }));
  });

  it("refuses another admin's review and a tampered revision", async () => {
    const { rahul, priya } = await twoAdmins();
    const priyaRevision = await reviewedRevision(priya);

    await expectStale(
      await archive(rahul, { confirm: true, revision: priyaRevision }),
    );
    for (const revision of [
      "not-a-revision",
      Buffer.from("garbage").toString("base64url"),
      Buffer.from(`${await membershipIdOf("rahul@example.com")}.99`).toString(
        "base64url",
      ),
    ]) {
      await expectStale(await archive(rahul, { confirm: true, revision }));
    }
    expect(await WeddingMember.countDocuments()).toBe(2);
  });

  it("validates the confirmation and the origin", async () => {
    const rahul = await signedInAdmin("rahul@example.com");
    const revision = await reviewedRevision(rahul);

    for (const payload of [
      { revision },
      { confirm: false, revision },
      { confirm: true },
      { confirm: true, revision: "" },
      { confirm: true, revision, weddingId: "x" },
    ]) {
      const response = await archive(rahul, payload);
      expect(response.status).toBe(422);
      expect((await body(response)).error.code).toBe("VALIDATION_ERROR");
    }

    const crossSite = await archive(
      rahul,
      { confirm: true, revision },
      { origin: "https://evil.example" },
    );
    expect(crossSite.status).toBe(403);
    expect((await body(crossSite)).error.code).toBe("ORIGIN_REJECTED");

    expect((await archive(undefined, { confirm: true, revision })).status).toBe(
      401,
    );
    expect((await Wedding.findOne().lean())?.status).toBe("active");
  });

  it("archives once when two admins remove at the same time", async () => {
    const { rahul, priya } = await twoAdmins();
    const [rahulRevision, priyaRevision] = await Promise.all([
      reviewedRevision(rahul),
      reviewedRevision(priya),
    ]);

    const responses = await Promise.all([
      archive(rahul, { confirm: true, revision: rahulRevision }),
      archive(priya, { confirm: true, revision: priyaRevision }),
    ]);
    const statuses = responses.map((response) => response.status);
    expect(statuses.filter((status) => status === 204)).toHaveLength(1);
    const loser = responses.find((response) => response.status !== 204)!;
    expect([404, 409]).toContain(loser.status);

    expect((await Wedding.findOne().lean())?.status).toBe("archived");
    expect(await WeddingMember.countDocuments()).toBe(0);
    expect(await ActivityLog.countDocuments({ action: "archived" })).toBe(1);
  });

  it("never leaves a membership in a removed wedding when archive races an accept", async () => {
    const rahul = await signedInAdmin("rahul@example.com");
    await invite(rahul, "priya@example.com", "manager");
    const token = latestTokenFor("priya@example.com");
    const priya = await signedInAccount("priya@example.com");
    const revision = await reviewedRevision(rahul);

    const [archived, accepted] = await Promise.all([
      archive(rahul, { confirm: true, revision }),
      accept(priya, { token, confirm: true }),
    ]);

    const wedding = (await Wedding.findOne().lean())!;
    if (wedding.status === "archived") {
      expect(archived.status).toBe(204);
      expect(accepted.status === 200 || accepted.status === 404).toBe(true);
      expect(await WeddingMember.countDocuments()).toBe(0);
    } else {
      expect(archived.status).toBe(409);
      expect(accepted.status).toBe(200);
      expect(await WeddingMember.countDocuments()).toBe(2);
    }
  });

  it("shuts the wedding to former members and pending invitations", async () => {
    const { rahul, priya } = await twoAdmins();
    await invite(rahul, "uncle@example.com", "manager");
    const uncleToken = latestTokenFor("uncle@example.com");
    const uncle = await signedInAccount("uncle@example.com");

    const revision = await reviewedRevision(rahul);
    expect((await archive(rahul, { confirm: true, revision })).status).toBe(
      204,
    );

    for (const cookie of [rahul, priya]) {
      const response = await updateWedding(cookie, { title: "Ours" });
      expect(response.status).toBe(404);
      expect((await removalImpact(cookie)).status).toBe(404);
    }
    expect((await preview(uncle, { token: uncleToken })).status).toBe(404);
    expect(
      (await accept(uncle, { token: uncleToken, confirm: true })).status,
    ).toBe(404);
    expect((await body(await listInvitations(uncle))).data).toEqual([]);

    // Each former member may start again.
    expect((await createWedding(rahul)).status).toBe(201);
    expect((await createWedding(priya)).status).toBe(201);
  });
});
