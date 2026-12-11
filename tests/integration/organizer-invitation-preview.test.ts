import { afterEach, describe, expect, it, vi } from "vitest";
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
  preview,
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
});

describe("POST /api/organizer-invitations/preview", () => {
  it("returns canAccept with full DTO including date, place, createdAt and inviter via token", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com", "admin");
    const token = latestTokenFor("priya@example.com");

    const priya = await signedInAccount("priya@example.com");
    const response = await preview(priya, { token });
    expect(response.status).toBe(200);
    const { data } = await body(response);
    expect(data.eligibility).toBe("canAccept");
    expect(data.invitation).toMatchObject({
      id: expect.any(String),
      role: "admin",
      expiresAt: expect.any(String),
      createdAt: expect.any(String),
      invitedBy: { fullName: "Rahul Sharma" },
      wedding: {
        coupleLabel: "Rahul & Priya",
        weddingDate: expect.any(String),
        // location is optional and not set in this test
      },
    });
    // createdAt should be a valid ISO string
    expect(new Date(data.invitation!.createdAt).toISOString()).toBe(
      data.invitation!.createdAt,
    );
  });

  it("returns canAccept with full DTO via inviteId", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    const inviteRes = await invite(cookie, "priya@example.com", "admin");
    const { data: inviteData } = await body(inviteRes);
    const inviteId = inviteData.id;

    const priya = await signedInAccount("priya@example.com");
    const response = await preview(priya, { inviteId });
    expect(response.status).toBe(200);
    const { data } = await body(response);
    expect(data.eligibility).toBe("canAccept");
    expect(data.invitation).toMatchObject({
      id: inviteId,
      role: "admin",
      invitedBy: { fullName: "Rahul Sharma" },
      wedding: { coupleLabel: "Rahul & Priya" },
    });
  });

  it("returns 422 when neither token nor inviteId is provided", async () => {
    const priya = await signedInAccount("priya@example.com");
    const response = await preview(priya, {});
    expect(response.status).toBe(422);
    const { error } = await body(response);
    expect(error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 422 when both token and inviteId are provided", async () => {
    const priya = await signedInAccount("priya@example.com");
    const response = await preview(priya, {
      token: "abc",
      inviteId: "507f1f77bcf86cd799439011",
    });
    expect(response.status).toBe(422);
    const { error } = await body(response);
    expect(error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 401 for signed-out request", async () => {
    const response = await preview(undefined, { token: "abc" });
    expect(response.status).toBe(401);
    const { error } = await body(response);
    expect(error.code).toBe("UNAUTHENTICATED");
  });

  it("returns 401 UNAUTHENTICATED for unverified account (session rejected)", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com");
    const token = latestTokenFor("priya@example.com");

    // Create a verified account and get a session
    const priya = await signedInAccount("priya@example.com");
    // Now un-verify the account
    await User.updateOne(
      { emailNormalized: "priya@example.com" },
      { $unset: { emailVerifiedAt: 1, mailboxConfirmed: 1 } },
    );
    // Use the same session cookie - session validation will reject it
    const response = await preview(priya, { token });
    expect(response.status).toBe(401);
    const { error } = await body(response);
    expect(error.code).toBe("UNAUTHENTICATED");
  });

  it("returns 404 for unknown token", async () => {
    const priya = await signedInAccount("priya@example.com");
    const response = await preview(priya, { token: "unknown-token" });
    expect(response.status).toBe(404);
    const { error } = await body(response);
    expect(error.code).toBe("INVITATION_NOT_FOUND");
  });

  it("returns 403 INVITATION_EMAIL_MISMATCH with only invitedEmailHint for token of another email", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com");
    const token = latestTokenFor("priya@example.com");

    const stranger = await signedInAccount("stranger@example.com");
    const response = await preview(stranger, { token });
    expect(response.status).toBe(403);
    const responseBody = await body(response);
    const { error } = responseBody;
    expect(error.code).toBe("INVITATION_EMAIL_MISMATCH");
    expect(error.details).toMatchObject({
      invitedEmailHint: expect.stringMatching(/^p.*@example\.com$/),
    });
    // No coupleLabel or names in the response
    const json = JSON.stringify(responseBody);
    expect(json).not.toContain("Rahul");
    expect(json).not.toContain("Priya");
    expect(json).not.toContain("coupleLabel");
  });

  it("returns 404 for inviteId of another email (no email hint)", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    const inviteRes = await invite(cookie, "priya@example.com");
    const { data: inviteData } = await body(inviteRes);
    const inviteId = inviteData.id;

    const stranger = await signedInAccount("stranger@example.com");
    const response = await preview(stranger, { inviteId });
    expect(response.status).toBe(404);
    const { error } = await body(response);
    expect(error.code).toBe("INVITATION_NOT_FOUND");
  });

  it("returns 410 INVITATION_EXPIRED at exactly expiresAt", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com");
    await OrganizerInvite.updateOne({}, { expiresAt: new Date() });
    const token = latestTokenFor("priya@example.com");

    const priya = await signedInAccount("priya@example.com");
    const response = await preview(priya, { token });
    expect(response.status).toBe(410);
    const { error } = await body(response);
    expect(error.code).toBe("INVITATION_EXPIRED");
  });

  it("returns 410 INVITATION_REVOKED for revoked invitation", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com");
    await OrganizerInvite.updateOne({}, { status: "revoked" });
    const token = latestTokenFor("priya@example.com");

    const priya = await signedInAccount("priya@example.com");
    const response = await preview(priya, { token });
    expect(response.status).toBe(410);
    const { error } = await body(response);
    expect(error.code).toBe("INVITATION_REVOKED");
  });

  it("returns 404 for archived wedding", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com");
    await Wedding.updateOne({}, { status: "archived" });
    const token = latestTokenFor("priya@example.com");

    const priya = await signedInAccount("priya@example.com");
    const response = await preview(priya, { token });
    expect(response.status).toBe(404);
    const { error } = await body(response);
    expect(error.code).toBe("INVITATION_NOT_FOUND");
  });

  it("returns mustDepart when caller is in another wedding", async () => {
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

    const response = await preview(priyaCookie, { token });
    expect(response.status).toBe(200);
    const { data } = await body(response);
    expect(data.eligibility).toBe("mustDepart");
    // Should include invitation for mustDepart so user can see what they're leaving for
    expect(data.invitation).toBeDefined();
    expect(data.invitation?.role).toBe("admin");
  });

  it("returns alreadyJoined, with the invitation, once the caller has joined", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com", "admin");
    const token = latestTokenFor("priya@example.com");
    const priya = await signedInAccount("priya@example.com");
    expect((await accept(priya, { token, confirm: true })).status).toBe(200);

    const response = await preview(priya, { token });
    expect(response.status).toBe(200);
    const { data } = await body(response);
    // The client reads the couple from the invitation, so it is always sent.
    expect(data).toMatchObject({
      eligibility: "alreadyJoined",
      invitation: { role: "admin", wedding: { coupleLabel: "Rahul & Priya" } },
    });
  });

  it("does not show a used invitation after the caller has left that wedding", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com");
    const token = latestTokenFor("priya@example.com");
    const priya = await signedInAccount("priya@example.com");
    expect((await accept(priya, { token, confirm: true })).status).toBe(200);
    const priyaUser = await User.findOne({
      emailNormalized: "priya@example.com",
    }).orFail();
    await WeddingMember.deleteOne({ userId: priyaUser._id });

    const response = await preview(priya, { token });
    expect(response.status).toBe(404);
    expect((await body(response)).error.code).toBe("INVITATION_NOT_FOUND");
  });

  it("includes the wedding's place when it has one", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await Wedding.updateOne({}, { location: "Udaipur, Rajasthan" });
    await invite(cookie, "priya@example.com");
    const token = latestTokenFor("priya@example.com");
    const priya = await signedInAccount("priya@example.com");

    const { data } = await body(await preview(priya, { token }));
    expect(data.invitation.wedding.location).toBe("Udaipur, Rajasthan");
  });

  it("rate limits preview requests", async () => {
    const cookie = await signedInAdmin("rahul@example.com");
    await invite(cookie, "priya@example.com", "admin");
    const token = latestTokenFor("priya@example.com");
    const priya = await signedInAccount("priya@example.com");

    // Make 61 requests (limit is 60 per hour)
    for (let i = 0; i < 61; i++) {
      const response = await preview(priya, { token });
      if (i < 60) {
        expect(response.status).toBe(200);
      } else {
        expect(response.status).toBe(429);
        const { error } = await body(response);
        expect(error.code).toBe("RATE_LIMITED");
      }
    }
  });
});
