import { afterEach, describe, expect, it, vi } from "vitest";
import { ActivityLog } from "@/features/activity/models/activity-log";
import { User } from "@/features/auth/models/user";
import { Wedding } from "@/features/wedding/models/wedding";
import { OrganizerInvite } from "@/features/wedding/models/organizer-invite";
import { hashToken } from "@/lib/auth/tokens";
import {
  failNextEmails,
  latestTokenFor,
  outbox,
  sendEmailMock,
} from "./helpers/email-outbox";
import { body } from "./helpers/requests";
import { setupTestDatabase } from "./helpers/test-database";
import {
  invite,
  listInvitations,
  signedInAccount,
  signedInAdmin,
  signedInManager,
} from "./helpers/weddings";

const availability = vi.hoisted(() => ({ enabled: true }));
vi.mock("@/features/wedding/constants", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/wedding/constants")>()),
  get ORGANIZER_INVITATIONS_AVAILABLE() {
    return availability.enabled;
  },
}));
setupTestDatabase();

afterEach(() => {
  availability.enabled = true;
  vi.useRealTimers();
});

const DAY_MS = 24 * 60 * 60 * 1000;

describe("POST /api/organizer-invitations", () => {
  it("holds invitations until joining is available", async () => {
    availability.enabled = false;
    const admin = await signedInAdmin("rahul@example.com");
    const before = outbox.length;
    expect((await invite(admin, "priya@example.com")).status).toBe(503);
    expect(await OrganizerInvite.countDocuments()).toBe(0);
    expect(outbox).toHaveLength(before);
  });
  it("saves the invitation and emails a link that works for seven days", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    vi.useFakeTimers({ toFake: ["Date"], now: new Date() });
    const issuedAt = Date.now();

    const response = await invite(cookie, "Priya@Example.com", "admin");
    expect(response.status).toBe(201);
    expect((await body(response)).data).toMatchObject({
      id: expect.any(String),
      email: "Priya@Example.com",
      role: "admin",
      status: "pending",
      emailDelivery: "sent",
      expiresAt: new Date(issuedAt + 7 * DAY_MS).toISOString(),
    });

    const message = outbox.findLast((item) => item.to === "Priya@Example.com");
    expect(message?.text).toContain("/join-wedding?token=");
    expect(message?.text).toContain("Rahul Sharma");

    // Only the digest is stored, never the emailed token.
    const token = latestTokenFor("Priya@Example.com");
    const saved = await OrganizerInvite.findOne().lean();
    expect(saved?.tokenHash).toBe(hashToken(token));
    expect(JSON.stringify(saved)).not.toContain(token);
    expect(saved?.emailNormalized).toBe("priya@example.com");
    expect(saved?.emailDelivery).toBe("sent");
    expect(await ActivityLog.countDocuments({ action: "invited" })).toBe(1);
  });

  it("refuses a second invitation while one is pending", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    expect((await invite(cookie, "priya@example.com")).status).toBe(201);

    const duplicate = await invite(cookie, "PRIYA@example.com");
    expect(duplicate.status).toBe(409);
    expect((await body(duplicate)).error.code).toBe("INVITATION_PENDING");
    expect(await OrganizerInvite.countDocuments()).toBe(1);
  });

  it("holds invitations until joining is available", async () => {
    availability.enabled = false;
    const admin = await signedInAdmin("rahul@example.com");
    const before = outbox.length;
    expect((await invite(admin, "priya@example.com")).status).toBe(503);
    expect(await OrganizerInvite.countDocuments()).toBe(0);
    expect(outbox).toHaveLength(before);
  });
  it("saves the invitation when the email fails, and a retry replaces the link", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    failNextEmails(true);
    const failed = await invite(cookie, "priya@example.com", "manager");
    expect(failed.status).toBe(201);
    expect((await body(failed)).data.emailDelivery).toBe("failed");
    const firstToken = latestTokenFor("priya@example.com");

    failNextEmails(false);
    const retried = await invite(cookie, "priya@example.com", "admin");
    expect(retried.status).toBe(200);
    expect((await body(retried)).data).toMatchObject({
      emailDelivery: "sent",
      role: "admin",
    });

    const secondToken = latestTokenFor("priya@example.com");
    expect(secondToken).not.toBe(firstToken);
    const saved = await OrganizerInvite.find().lean();
    expect(saved).toHaveLength(1);
    expect(saved[0].tokenHash).toBe(hashToken(secondToken));
    expect(saved[0].emailDelivery).toBe("sent");

    // The delivered invitation is pending again, so a third try conflicts.
    expect((await invite(cookie, "priya@example.com")).status).toBe(409);
  });

  it("keeps a retry from rotating an in-flight email link", async () => {
    const admin = await signedInAdmin("rahul@example.com");
    failNextEmails(true);
    await invite(admin, "priya@example.com");
    const sending = Promise.withResolvers<void>();
    const finish = Promise.withResolvers<void>();
    sendEmailMock.mockImplementationOnce(async (message) => {
      outbox.push(message);
      sending.resolve();
      await finish.promise;
      return { ok: true, id: "test" };
    });
    const retry = invite(admin, "priya@example.com");
    await sending.promise;
    try {
      expect((await invite(admin, "priya@example.com")).status).toBe(409);
    } finally {
      finish.resolve();
    }
    expect((await retry).status).toBe(200);
    expect(await OrganizerInvite.findOne().lean()).toMatchObject({
      emailDelivery: "sent",
      tokenHash: hashToken(latestTokenFor("priya@example.com")),
    });
  });

  it("lets a fresh invitation replace an expired one", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com");
    await OrganizerInvite.updateOne(
      {},
      { expiresAt: new Date(Date.now() - 1) },
    );

    const again = await invite(cookie, "priya@example.com");
    expect(again.status).toBe(201);
    const statuses = (await OrganizerInvite.find().lean()).map(
      (item) => item.status,
    );
    expect(statuses.sort()).toEqual(["expired", "pending"]);
  });

  it("rejects your own address and existing organizers", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    const own = await invite(cookie, "RAHUL@example.com");
    expect(own.status).toBe(422);
    expect((await body(own)).error.fields.email).toBeDefined();

    await signedInManager("anita@example.com", "rahul@example.com");
    const member = await invite(cookie, "anita@example.com");
    expect(member.status).toBe(409);
    expect((await body(member)).error.code).toBe("ALREADY_ORGANIZER");
    expect(await OrganizerInvite.countDocuments()).toBe(0);
  });

  it("validates the email and role", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    const badEmail = await invite(cookie, "not-an-email");
    expect(badEmail.status).toBe(422);
    expect((await body(badEmail)).error.fields.email).toBeDefined();

    const badRole = await invite(cookie, "priya@example.com", "owner" as never);
    expect(badRole.status).toBe(422);
    expect((await body(badRole)).error.fields.role).toBeDefined();
  });

  it("is for admins of a wedding only", async () => {
    await signedInAdmin("rahul@example.com");
    const manager = await signedInManager(
      "anita@example.com",
      "rahul@example.com",
    );
    const forbidden = await invite(manager, "priya@example.com");
    expect(forbidden.status).toBe(403);

    const noWedding = await signedInAccount("meera@example.com");
    expect((await invite(noWedding, "priya@example.com")).status).toBe(404);
    expect((await invite(undefined, "priya@example.com")).status).toBe(401);
    expect(await OrganizerInvite.countDocuments()).toBe(0);
  });
});

describe("GET /api/account/organizer-invitations", () => {
  it("lists pending invitations for the signed-in email only", async () => {
    const admin = await signedInAdmin("rahul@example.com");
    await invite(admin, "priya@example.com", "admin");
    await invite(admin, "someone-else@example.com");
    const priya = await signedInAccount("priya@example.com");

    const response = await listInvitations(priya);
    expect(response.status).toBe(200);
    const { data, meta } = await body(response);
    expect(data).toEqual([
      {
        id: expect.any(String),
        role: "admin",
        expiresAt: expect.any(String),
        createdAt: expect.any(String),
        wedding: {
          coupleLabel: "Rahul & Priya",
          weddingDate: expect.any(String),
        },
        invitedBy: { fullName: "Rahul Sharma" },
      },
    ]);
    expect(meta).toEqual({ limit: 25, nextCursor: null, hasMore: false });
    expect(JSON.stringify(data)).not.toContain("tokenHash");

    const other = await signedInAccount("meera@example.com");
    expect((await body(await listInvitations(other))).data).toEqual([]);
  });

  it("leaves out expired and revoked invitations", async () => {
    const admin = await signedInAdmin("rahul@example.com");
    await invite(admin, "priya@example.com");
    const priya = await signedInAccount("priya@example.com");
    expect((await body(await listInvitations(priya))).data).toHaveLength(1);

    await OrganizerInvite.updateOne(
      {},
      { expiresAt: new Date(Date.now() - 1) },
    );
    expect((await body(await listInvitations(priya))).data).toEqual([]);

    await OrganizerInvite.updateOne(
      {},
      { expiresAt: new Date(Date.now() + DAY_MS), status: "revoked" },
    );
    expect((await body(await listInvitations(priya))).data).toEqual([]);
  });

  it("pages through invitations from several weddings", async () => {
    const first = await signedInAdmin("rahul@example.com");
    const second = await signedInAdmin("anita@example.com");
    await invite(first, "priya@example.com");
    await invite(second, "priya@example.com");
    const priya = await signedInAccount("priya@example.com");

    const page1 = await body(await listInvitations(priya, "?limit=1"));
    expect(page1.data).toHaveLength(1);
    expect(page1.meta).toMatchObject({ limit: 1, hasMore: true });
    expect(page1.meta.nextCursor).toEqual(expect.any(String));

    const page2 = await body(
      await listInvitations(
        priya,
        `?limit=1&cursor=${encodeURIComponent(page1.meta.nextCursor)}`,
      ),
    );
    expect(page2.data).toHaveLength(1);
    expect(page2.meta).toMatchObject({ hasMore: false, nextCursor: null });
    expect(page2.data[0].id).not.toBe(page1.data[0].id);
    const newest = await OrganizerInvite.findById(page1.data[0].id).orFail();
    await Wedding.updateOne({ _id: newest.weddingId }, { status: "archived" });
    const eligible = await body(await listInvitations(priya, "?limit=1"));
    expect(eligible.data).toEqual(page2.data);
    expect(eligible.meta.hasMore).toBe(false);
  });

  it("rejects bad paging options and anonymous callers", async () => {
    const priya = await signedInAccount("priya@example.com");
    for (const query of ["?limit=0", "?limit=101", "?limit=abc"]) {
      expect((await listInvitations(priya, query)).status).toBe(400);
    }
    const badCursor = await listInvitations(priya, "?cursor=not-a-cursor");
    expect(badCursor.status).toBe(400);
    expect((await body(badCursor)).error.code).toBe("INVALID_CURSOR");
    expect((await listInvitations(undefined)).status).toBe(401);
  });

  it("does not list invitations for an unverified email", async () => {
    const admin = await signedInAdmin("rahul@example.com");
    await invite(admin, "priya@example.com");
    const priya = await signedInAccount("priya@example.com");
    await User.updateOne(
      { emailNormalized: "priya@example.com" },
      { $unset: { emailVerifiedAt: 1 } },
    );
    expect((await listInvitations(priya)).status).toBe(401);
  });
});
