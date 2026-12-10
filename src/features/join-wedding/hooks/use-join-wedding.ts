"use client";

import { useCallback, useEffect, useReducer } from "react";
import { useRouter } from "next/navigation";
import { loginUrl } from "@/features/auth/format";
import {
  acceptInvitation,
  listInvitations,
  previewInvitation,
} from "../client/join-wedding-client";
import { foundToast, TOASTS } from "../copy";
import {
  INITIAL_JOIN_STATE,
  joinReducer,
  type JoinView,
} from "../join-wedding-state";
import type { Invitation, InvitationRef } from "../types";

type UseJoinWeddingOptions = {
  /** Invitation named in the URL: an email token or an inbox id. */
  initialRef: InvitationRef | null;
  /** This page with its query, for returning after login. */
  returnPath: string;
  showToast: (text: string) => void;
};

/**
 * Loads the invitations for this email, opens the one named in the URL, and
 * runs "Check for invitations" and "Accept invitation".
 */
export function useJoinWedding({
  initialRef,
  returnPath,
  showToast,
}: UseJoinWeddingOptions) {
  const router = useRouter();
  const [state, dispatch] = useReducer(joinReducer, INITIAL_JOIN_STATE);
  const token = initialRef && "token" in initialRef ? initialRef.token : null;
  const inviteId =
    initialRef && "inviteId" in initialRef ? initialRef.inviteId : null;

  const toLogin = useCallback(() => {
    router.replace(loginUrl("login-required", returnPath));
  }, [router, returnPath]);

  useEffect(() => {
    let active = true;
    async function load() {
      const [list, preview] = await Promise.all([
        listInvitations(),
        token ? previewInvitation({ token }) : null,
      ]);
      if (!active) return;
      if (
        (!list.ok && list.failure === "unauthenticated") ||
        (preview && !preview.ok && preview.failure === "unauthenticated")
      ) {
        toLogin();
        return;
      }
      if (!list.ok) {
        dispatch({ type: "loadFailed" });
        return;
      }

      let open: JoinView | undefined;
      if (token && preview?.ok) {
        const found = preview.data;
        open =
          found.eligibility === "alreadyJoined"
            ? {
                name: "unavailable",
                unavailable: {
                  reason: "alreadyJoined",
                  coupleLabel: found.coupleLabel,
                },
              }
            : { name: "invite", invitation: found.invitation, ref: { token } };
      } else if (preview && !preview.ok && preview.failure === "unavailable") {
        open = { name: "unavailable", unavailable: preview.unavailable };
      } else if (preview) {
        showToast(TOASTS.openFailed);
      } else if (inviteId) {
        const picked = list.data.find((item) => item.id === inviteId);
        if (picked) {
          open = {
            name: "invite",
            invitation: picked,
            ref: { inviteId: picked.id },
          };
        }
      }
      dispatch({ type: "loaded", invitations: list.data, open });
    }
    void load();
    return () => {
      active = false;
    };
  }, [token, inviteId, toLogin, showToast]);

  async function check() {
    dispatch({ type: "checkStarted" });
    const result = await listInvitations();
    if (!result.ok) {
      if (result.failure === "unauthenticated") return toLogin();
      dispatch({ type: "checkFailed" });
      return;
    }
    dispatch({ type: "checked", invitations: result.data });
    if (result.data.length) showToast(foundToast(result.data.length));
  }

  function open(invitation: Invitation) {
    dispatch({ type: "opened", invitation });
    window.scrollTo(0, 0);
  }

  async function accept() {
    if (state.view.name !== "invite" || state.accept === "accepting") return;
    dispatch({ type: "acceptStarted" });
    const result = await acceptInvitation(state.view.ref);
    if (result.ok) {
      dispatch({ type: "accepted", ...result.data });
      window.scrollTo(0, 0);
      return;
    }
    if (result.failure === "unavailable") {
      dispatch({ type: "unavailable", unavailable: result.unavailable });
      return;
    }
    if (result.failure === "unauthenticated") return toLogin();
    dispatch({ type: "acceptFailed" });
    // Another wedding was joined meanwhile: reload the membership so the
    // page shows the "already belong to a wedding" guidance instead.
    if (result.failure === "alreadyMember") router.refresh();
  }

  return {
    state,
    check: () => void check(),
    open,
    backToList: () => dispatch({ type: "backToList" }),
    accept: () => void accept(),
  };
}
