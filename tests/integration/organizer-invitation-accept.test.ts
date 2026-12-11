import { afterEach, describe, expect, it, vi } from "vitest";
import { ActivityLog } from "@/features/activity/models/activity-log";
import { User } from "@/features/auth/models/user";
import { Wedding } from "@/features/wedding/models/wedding";
import { OrganizerInvite } from "@/features/wedding/models/organizer-invite";
import { WeddingMember } from "@/features/wedding/models/wedding-member";
import { latestTokenFor } from "./helpers/email-outbox";
import { body } from "./helpers/requests";
import { setupTestDatabase } from "./helpers/test-database";
import {
  accept,
  invite,
  leave,
  listInvitations,
  membershipIdOf,
  signedInAccount,
  signedInAdmin,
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
  vi.restoreAllMocks();
});

async function userId(email: string) {
  return (await User.findOne({ emailNormalized: email }).orFail())._id;
}

describe("POST /api/organizer-invitations/accept", () => {
  it("accepts invitation: creates membership, marks invitation accepted, increments membershipRevision, records activity", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com", "admin");
    const token = latestTokenFor("priya@example.com");

    const priya = await signedInAccount("priya@example.com");
    const response = await accept(priya, { token, confirm: true });
    expect(response.status).toBe(200);
    const { data } = await body(response);
    expect(data.membership).toMatchObject({
      weddingId: expect.any(String),
      role: "admin",
    });
    expect(data.nextPath).toBe("/dashboard");

    // Invitation should be marked accepted
    const savedInvite = await OrganizerInvite.findOne().lean();
    expect(savedInvite?.status).toBe("accepted");
    expect(savedInvite?.acceptedByUserId).toBeDefined();
    expect(savedInvite?.acceptedAt).toBeDefined();

    // Both revisions guard against stale membership and removal reviews
    const wedding = await Wedding.findOne().lean();
    expect(wedding?.membershipRevision).toBe(1);
    expect(wedding?.removalImpactRevision).toBe(1);

    // Activity record created
    const activity = await ActivityLog.findOne({ action: "joined" }).lean();
    expect(activity).toBeDefined();
    expect(activity?.module).toBe("organizers");
    expect(activity?.entityType).toBe("organizerInvite");
    expect(activity?.description).toBe("Joined as admin");
  });

  it("invitation no longer appears in list after acceptance", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com", "admin");
    // Read the invitation link before signing up, which sends its own email.
    const token = latestTokenFor("priya@example.com");
    const priya = await signedInAccount("priya@example.com");
    expect((await accept(priya, { token, confirm: true })).status).toBe(200);

    const { data } = await body(await listInvitations(priya));
    expect(data).toHaveLength(0);
  });

  it("returns 422 when confirm is missing", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com");
    const token = latestTokenFor("priya@example.com");

    const priya = await signedInAccount("priya@example.com");
    const response = await accept(priya, { token });
    expect(response.status).toBe(422);
    const { error } = await body(response);
    expect(error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 422 when confirm is false", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com");
    const token = latestTokenFor("priya@example.com");

    const priya = await signedInAccount("priya@example.com");
    const response = await accept(priya, { token, confirm: false });
    expect(response.status).toBe(422);
    const { error } = await body(response);
    expect(error.code).toBe("VALIDATION_ERROR");
  });

  it("accepting a second time returns 200 with existing membership, no duplicate activity", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com", "admin");
    const token = latestTokenFor("priya@example.com");

    const priya = await signedInAccount("priya@example.com");
    await accept(priya, { token, confirm: true });
    const response2 = await accept(priya, { token, confirm: true });
    expect(response2.status).toBe(200);
    const { data } = await body(response2);
    expect(data.membership.role).toBe("admin");

    // Only one membership
    expect(await WeddingMember.countDocuments()).toBe(2); // rahul + priya
    // Only one joined activity
    expect(await ActivityLog.countDocuments({ action: "joined" })).toBe(1);
  });

  it("returns 409 ALREADY_WEDDING_MEMBER when in another wedding", async () => {
    // Create first wedding with admin rahul
    const rahulCookie = await signedInAdmin("rahul@example.com");
    await invite(rahulCookie, "priya@example.com", "admin");
    const token = latestTokenFor("priya@example.com");

    // Create second wedding with admin anita
    await signedInAdmin("anita@example.com");

    // Priya signs in (creates account) and joins anita's wedding as manager
    const priyaCookie = await signedInAccount("priya@example.com");
    const [anita] = await User.find({
      emailNormalized: "anita@example.com",
    }).lean();
    const [priya] = await User.find({
      emailNormalized: "priya@example.com",
    }).lean();
    const anitaMembership = await WeddingMember.findOne({
      userId: anita!._id,
    }).lean();
    await WeddingMember.create({
      userId: priya!._id,
      weddingId: anitaMembership!.weddingId,
      role: "manager",
      joinedAt: new Date(),
    });

    const response = await accept(priyaCookie, { token, confirm: true });
    expect(response.status).toBe(409);
    const { error } = await body(response);
    expect(error.code).toBe("ALREADY_WEDDING_MEMBER");

    // Both weddings unchanged
    expect(await Wedding.countDocuments()).toBe(2);
    expect(await WeddingMember.countDocuments()).toBe(3); // rahul, anita, priya
    expect(await OrganizerInvite.findOne().lean()).toMatchObject({
      status: "pending",
    });
  });

  it("returns 410 for expired invitation", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com");
    await OrganizerInvite.updateOne({}, { expiresAt: new Date() });
    const token = latestTokenFor("priya@example.com");

    const priya = await signedInAccount("priya@example.com");
    const response = await accept(priya, { token, confirm: true });
    expect(response.status).toBe(410);
    const { error } = await body(response);
    expect(error.code).toBe("INVITATION_EXPIRED");
  });

  it("returns 410 for revoked invitation", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com");
    await OrganizerInvite.updateOne({}, { status: "revoked" });
    const token = latestTokenFor("priya@example.com");

    const priya = await signedInAccount("priya@example.com");
    const response = await accept(priya, { token, confirm: true });
    expect(response.status).toBe(410);
    const { error } = await body(response);
    expect(error.code).toBe("INVITATION_REVOKED");
  });

  it("returns 403 INVITATION_EMAIL_MISMATCH for token of another email", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com");
    const token = latestTokenFor("priya@example.com");

    const stranger = await signedInAccount("stranger@example.com");
    const response = await accept(stranger, { token, confirm: true });
    expect(response.status).toBe(403);
    const { error } = await body(response);
    expect(error.code).toBe("INVITATION_EMAIL_MISMATCH");
  });

  it("returns 404 for inviteId of another email", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    const inviteRes = await invite(cookie, "priya@example.com");
    const { data: inviteData } = await body(inviteRes);
    const inviteId = inviteData.id;

    const stranger = await signedInAccount("stranger@example.com");
    const response = await accept(stranger, { inviteId, confirm: true });
    expect(response.status).toBe(404);
    const { error } = await body(response);
    expect(error.code).toBe("INVITATION_NOT_FOUND");
  });

  it("joins nothing when the invitation is revoked after the checks", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com");
    const token = latestTokenFor("priya@example.com");
    const priya = await signedInAccount("priya@example.com");

    // Revoke the invitation after the service has read it as pending, just
    // before it loads the wedding, so only the write-time check can catch it.
    const findWedding = Wedding.findOne.bind(Wedding);
    vi.spyOn(Wedding, "findOne").mockImplementationOnce(((
      ...args: Parameters<typeof Wedding.findOne>
    ) => {
      const query = findWedding(...args);
      return {
        lean: async () => {
          await OrganizerInvite.updateOne({}, { status: "revoked" });
          return query.lean();
        },
      };
    }) as unknown as typeof Wedding.findOne);

    const response = await accept(priya, { token, confirm: true });
    expect(response.status).toBe(410);
    expect((await body(response)).error.code).toBe("INVITATION_REVOKED");
    expect(
      await WeddingMember.exists({ userId: await userId("priya@example.com") }),
    ).toBeNull();
    expect((await Wedding.findOne().lean())?.membershipRevision).toBe(0);
    expect(await ActivityLog.countDocuments({ action: "joined" })).toBe(0);
  });

  it("never lets a used invitation readmit a former member", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com");
    const token = latestTokenFor("priya@example.com");
    const priya = await signedInAccount("priya@example.com");
    expect((await accept(priya, { token, confirm: true })).status).toBe(200);
    const left = await leave(priya, {
      confirm: true,
      membershipId: await membershipIdOf("priya@example.com"),
    });
    expect(left.status).toBe(204);

    const response = await accept(priya, { token, confirm: true });
    expect(response.status).toBe(404);
    expect((await body(response)).error.code).toBe("INVITATION_NOT_FOUND");
    expect(
      await WeddingMember.exists({ userId: await userId("priya@example.com") }),
    ).toBeNull();
    expect(await ActivityLog.countDocuments({ action: "joined" })).toBe(1);
  });

  it("two concurrent accepts result in exactly one membership", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com", "admin");
    const token = latestTokenFor("priya@example.com");

    const priya = await signedInAccount("priya@example.com");
    const [res1, res2] = await Promise.all([
      accept(priya, { token, confirm: true }),
      accept(priya, { token, confirm: true }),
    ]);
    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);

    // Exactly one membership for priya
    expect(
      await WeddingMember.countDocuments({
        userId: await userId("priya@example.com"),
      }),
    ).toBe(1);
    // Only one joined activity
    expect(await ActivityLog.countDocuments({ action: "joined" })).toBe(1);
  });

  it("returns 403 INVITATION_EMAIL_MISMATCH when accepted invitation token used by another account", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com", "admin");
    const token = latestTokenFor("priya@example.com");

    const priya = await signedInAccount("priya@example.com");
    await accept(priya, { token, confirm: true });

    // Now another account tries to use the same token
    const stranger = await signedInAccount("stranger@example.com");
    const response = await accept(stranger, { token, confirm: true });
    expect(response.status).toBe(403);
    const { error } = await body(response);
    expect(error.code).toBe("INVITATION_EMAIL_MISMATCH");
  });

  it("rate limits accept requests", async () => {
    const priya = await signedInAccount("priya@example.com");

    // Make 21 requests with invalid tokens (limit is 20 per hour)
    for (let i = 0; i < 21; i++) {
      const response = await accept(priya, {
        token: `invalid-token-${i}`,
        confirm: true,
      });
      if (i < 20) {
        expect(response.status).toBe(404); // INVITATION_NOT_FOUND
      } else {
        expect(response.status).toBe(429);
        const { error } = await body(response);
        expect(error.code).toBe("RATE_LIMITED");
      }
    }
  });
});
