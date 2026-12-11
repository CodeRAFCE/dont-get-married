import {
  PATCH as updateWeddingRoute,
  POST as createWeddingRoute,
} from "@/app/api/wedding/route";
import { POST as inviteRoute } from "@/app/api/organizer-invitations/route";
import { POST as previewRoute } from "@/app/api/organizer-invitations/preview/route";
import { POST as acceptRoute } from "@/app/api/organizer-invitations/accept/route";
import { GET as listInvitationsRoute } from "@/app/api/account/organizer-invitations/route";
import { User } from "@/features/auth/models/user";
import { WeddingMember } from "@/features/wedding/models/wedding-member";
import { addYears, todayInTimeZone } from "@/lib/dates";
import { createVerifiedAccount, loginAs } from "./accounts";
import { getRequest, jsonRequest } from "./requests";

/** A valid wedding date one year out, in the default time zone. */
export const WEDDING_DATE = addYears(todayInTimeZone("Asia/Kolkata"), 1);

export function weddingBody(overrides: Record<string, unknown> = {}) {
  return {
    partnerOneName: "Rahul",
    partnerTwoName: "Priya",
    weddingDate: WEDDING_DATE,
    timezone: "Asia/Kolkata",
    ...overrides,
  };
}

export function createWedding(
  cookie: string | undefined,
  overrides: Record<string, unknown> = {},
) {
  return createWeddingRoute(
    jsonRequest("/api/wedding", weddingBody(overrides), { cookie }),
  );
}

export function updateWedding(
  cookie: string | undefined,
  patch: Record<string, unknown>,
) {
  return updateWeddingRoute(
    jsonRequest("/api/wedding", patch, { cookie, method: "PATCH" }),
  );
}

export function invite(
  cookie: string | undefined,
  email: string,
  role: "admin" | "manager" = "manager",
) {
  return inviteRoute(
    jsonRequest("/api/organizer-invitations", { email, role }, { cookie }),
  );
}

export function listInvitations(cookie: string | undefined, query = "") {
  return listInvitationsRoute(
    getRequest(`/api/account/organizer-invitations${query}`, cookie),
  );
}

/** A verified, signed-in account with no wedding. Returns its session cookie. */
export async function signedInAccount(email: string) {
  await createVerifiedAccount(email);
  return loginAs(email);
}

/** A verified account that has created a wedding and is its admin. */
export async function signedInAdmin(email: string) {
  const cookie = await signedInAccount(email);
  const response = await createWedding(cookie);
  if (response.status !== 201) throw new Error(`wedding: ${response.status}`);
  return cookie;
}

/** A verified account added to `adminEmail`'s wedding as a manager. */
export async function signedInManager(email: string, adminEmail: string) {
  const cookie = await signedInAccount(email);
  const [user, admin] = await Promise.all([
    User.findOne({ emailNormalized: email }).lean(),
    User.findOne({ emailNormalized: adminEmail }).lean(),
  ]);
  const adminMembership = await WeddingMember.findOne({
    userId: admin!._id,
  }).lean();
  await WeddingMember.create({
    userId: user!._id,
    weddingId: adminMembership!.weddingId,
    role: "manager",
    joinedAt: new Date(),
  });
  return cookie;
}

/** `POST /api/organizer-invitations/preview` as the given account. */
export function preview(
  cookie: string | undefined,
  body: { token?: string; inviteId?: string },
) {
  return previewRoute(
    jsonRequest("/api/organizer-invitations/preview", body, { cookie }),
  );
}

/** `POST /api/organizer-invitations/accept` as the given account. */
export function accept(
  cookie: string | undefined,
  body: { token?: string; inviteId?: string; confirm?: boolean },
) {
  return acceptRoute(
    jsonRequest("/api/organizer-invitations/accept", body, { cookie }),
  );
}
