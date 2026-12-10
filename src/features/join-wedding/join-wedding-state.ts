import type { OrganizerRole } from "@/features/wedding/constants";
import type { Invitation, InvitationRef, Unavailable } from "./types";

/** The one screen shown inside the card. */
export type JoinView =
  | { name: "checking" }
  | { name: "waiting" }
  | { name: "list" }
  | { name: "invite"; invitation: Invitation; ref: InvitationRef }
  | {
      name: "success";
      invitation: Invitation;
      role: OrganizerRole;
      nextPath: string;
    }
  | { name: "unavailable"; unavailable: Unavailable };

export type JoinState = {
  view: JoinView;
  invitations: Invitation[];
  /** "Check for invitations", independent of the first load. */
  check: "idle" | "checking" | "checked" | "failed";
  accept: "idle" | "accepting" | "failed";
};

export type JoinAction =
  | { type: "loaded"; invitations: Invitation[]; open?: JoinView }
  | { type: "loadFailed" }
  | { type: "checkStarted" }
  | { type: "checked"; invitations: Invitation[] }
  | { type: "checkFailed" }
  | { type: "opened"; invitation: Invitation }
  | { type: "backToList" }
  | { type: "acceptStarted" }
  | { type: "accepted"; role: OrganizerRole; nextPath: string }
  | { type: "acceptFailed" }
  | { type: "unavailable"; unavailable: Unavailable };

export const INITIAL_JOIN_STATE: JoinState = {
  view: { name: "checking" },
  invitations: [],
  check: "idle",
  accept: "idle",
};

function listOrWaiting(invitations: Invitation[]): JoinView {
  return invitations.length ? { name: "list" } : { name: "waiting" };
}

export function joinReducer(state: JoinState, action: JoinAction): JoinState {
  switch (action.type) {
    case "loaded":
      return {
        ...state,
        invitations: action.invitations,
        view: action.open ?? listOrWaiting(action.invitations),
      };
    case "loadFailed":
      return { ...state, view: { name: "waiting" }, check: "failed" };
    case "checkStarted":
      return { ...state, check: "checking" };
    case "checked":
      return {
        ...state,
        invitations: action.invitations,
        view: listOrWaiting(action.invitations),
        check: action.invitations.length ? "idle" : "checked",
      };
    case "checkFailed":
      return { ...state, view: { name: "waiting" }, check: "failed" };
    case "opened":
      return {
        ...state,
        view: {
          name: "invite",
          invitation: action.invitation,
          ref: { inviteId: action.invitation.id },
        },
        accept: "idle",
      };
    case "backToList":
      return {
        ...state,
        view: listOrWaiting(state.invitations),
        accept: "idle",
      };
    case "acceptStarted":
      return { ...state, accept: "accepting" };
    case "accepted":
      if (state.view.name !== "invite") return state;
      return {
        ...state,
        view: {
          name: "success",
          invitation: state.view.invitation,
          role: action.role,
          nextPath: action.nextPath,
        },
        accept: "idle",
      };
    case "acceptFailed":
      return { ...state, accept: "failed" };
    case "unavailable":
      return {
        ...state,
        view: { name: "unavailable", unavailable: action.unavailable },
        accept: "idle",
      };
  }
}
