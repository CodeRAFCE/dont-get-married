import { describe, expect, it } from "vitest";
import {
  backTarget,
  invitationDateLine,
  joinWeddingPath,
  membershipLine,
  parseEntry,
  parseInvitationRef,
  sentText,
} from "@/features/join-wedding/format";
import {
  INITIAL_JOIN_STATE,
  joinReducer,
  type JoinState,
} from "@/features/join-wedding/join-wedding-state";
import type { Invitation } from "@/features/join-wedding/types";

const invitation: Invitation = {
  id: "inv-1",
  coupleLabel: "Ananya & Kabir",
  inviterName: "Ananya Sharma",
  role: "manager",
};

describe("join wedding URL", () => {
  it("defaults an unknown entry to onboarding", () => {
    expect(parseEntry("settings")).toBe("settings");
    expect(parseEntry("admin")).toBe("onboarding");
    expect(parseEntry(undefined)).toBe("onboarding");
  });

  it("prefers the email token over an inbox id", () => {
    expect(parseInvitationRef({ token: "t", invite: "i" })).toEqual({
      token: "t",
    });
    expect(parseInvitationRef({ invite: "i" })).toEqual({ inviteId: "i" });
    expect(parseInvitationRef({ token: ["t"] })).toBeNull();
  });

  it("rebuilds the page path for returning after login", () => {
    expect(joinWeddingPath("onboarding", null)).toBe("/join-wedding");
    expect(joinWeddingPath("email", { token: "abc" })).toBe(
      "/join-wedding?entry=email&token=abc",
    );
    expect(joinWeddingPath("onboarding", { inviteId: "i1" })).toBe(
      "/join-wedding?invite=i1",
    );
  });
});

describe("backTarget", () => {
  it("sends someone without a wedding back to setup", () => {
    expect(backTarget("settings", false).href).toBe("/onboarding");
  });

  it("sends a member to settings or the dashboard", () => {
    expect(backTarget("settings", true).href).toBe("/account");
    expect(backTarget("email", true).href).toBe("/dashboard");
  });
});

describe("display text", () => {
  it("skips missing parts of the date line", () => {
    expect(invitationDateLine("2027-02-14", "Udaipur")).toBe(
      "Sunday, 14 February 2027 · Udaipur",
    );
    expect(invitationDateLine(undefined, "Udaipur")).toBe("Udaipur");
    expect(invitationDateLine()).toBe("");
  });

  it("says when an invitation was sent", () => {
    const now = new Date(2026, 11, 10, 9);
    expect(sentText(new Date(2026, 11, 10, 1).toISOString(), now)).toBe(
      "sent today",
    );
    expect(sentText(new Date(2026, 11, 9, 23).toISOString(), now)).toBe(
      "sent yesterday",
    );
    expect(sentText(new Date(2026, 11, 7).toISOString(), now)).toBe(
      "sent 3 days ago",
    );
    expect(sentText("not a date", now)).toBe("");
  });

  it("describes the current membership", () => {
    expect(
      membershipLine({
        coupleLabel: "Priya & Rahul",
        weddingDate: "2027-03-06",
        location: null,
        role: "admin",
      }),
    ).toBe("6 Mar 2027 · You're an admin");
  });
});

describe("joinReducer", () => {
  const listed: JoinState = {
    ...INITIAL_JOIN_STATE,
    view: { name: "list" },
    invitations: [invitation],
  };

  it("shows the list or the waiting screen after loading", () => {
    expect(
      joinReducer(INITIAL_JOIN_STATE, { type: "loaded", invitations: [] }).view,
    ).toEqual({ name: "waiting" });
    expect(
      joinReducer(INITIAL_JOIN_STATE, {
        type: "loaded",
        invitations: [invitation],
      }).view,
    ).toEqual({ name: "list" });
  });

  it("reports a failed first load as a failed check", () => {
    const state = joinReducer(INITIAL_JOIN_STATE, { type: "loadFailed" });
    expect(state.view).toEqual({ name: "waiting" });
    expect(state.check).toBe("failed");
  });

  it("marks an empty check as checked, not failed", () => {
    const state = joinReducer(
      { ...INITIAL_JOIN_STATE, view: { name: "waiting" }, check: "checking" },
      { type: "checked", invitations: [] },
    );
    expect(state.check).toBe("checked");
  });

  it("keeps the invitation open when accepting fails", () => {
    const opened = joinReducer(listed, { type: "opened", invitation });
    const failed = joinReducer(opened, { type: "acceptFailed" });
    expect(failed.view.name).toBe("invite");
    expect(failed.accept).toBe("failed");
    expect(joinReducer(failed, { type: "backToList" })).toMatchObject({
      view: { name: "list" },
      accept: "idle",
    });
  });

  it("moves to success with the role the server gave", () => {
    const opened = joinReducer(listed, { type: "opened", invitation });
    const joined = joinReducer(opened, {
      type: "accepted",
      role: "admin",
      nextPath: "/dashboard",
    });
    expect(joined.view).toMatchObject({ name: "success", role: "admin" });
  });
});
