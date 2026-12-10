"use client";

import { useJoinWedding } from "../hooks/use-join-wedding";
import { useToast } from "../hooks/use-toast";
import { PAGE } from "../copy";
import { backTarget } from "../format";
import type { CurrentMembership, InvitationRef, JoinEntry } from "../types";
import { CheckingView } from "../views/checking-view";
import { InviteView } from "../views/invite-view";
import { ListView } from "../views/list-view";
import { SuccessView } from "../views/success-view";
import { UnavailableView } from "../views/unavailable-view";
import { WaitingView } from "../views/waiting-view";
import { BackLink } from "./back-link";
import { Toast } from "./toast";
import styles from "./join-wedding-flow.module.css";

type JoinWeddingFlowProps = {
  email: string;
  entry: JoinEntry;
  membership: CurrentMembership | null;
  initialRef: InvitationRef | null;
  returnPath: string;
};

/** The card that moves between checking, the list, one invitation and the result. */
export function JoinWeddingFlow({
  email,
  entry,
  membership,
  initialRef,
  returnPath,
}: JoinWeddingFlowProps) {
  const toast = useToast();
  const { state, check, open, backToList, accept } = useJoinWedding({
    initialRef,
    returnPath,
    showToast: toast.show,
  });
  const { view, invitations } = state;
  const back = backTarget(entry, Boolean(membership));
  const departed = entry === "departed" && !membership;
  const busy = state.check === "checking" || state.accept === "accepting";

  return (
    <main className={styles.main} aria-busy={view.name === "checking" || busy}>
      <div className={styles.column}>
        {view.name === "invite" && invitations.length > 1 ? (
          <BackLink label={PAGE.allInvitations} onClick={backToList} />
        ) : (
          view.name !== "checking" &&
          view.name !== "success" && (
            <BackLink label={back.label} href={back.href} />
          )
        )}
        <div className={styles.card}>
          {view.name === "checking" && <CheckingView />}
          {view.name === "waiting" && (
            <WaitingView
              email={email}
              membership={membership}
              check={state.check}
              onCheck={check}
              canCreate={entry !== "settings" && !membership}
              onToast={toast.show}
            />
          )}
          {view.name === "list" && (
            <ListView
              invitations={invitations}
              email={email}
              membership={membership}
              onOpen={open}
            />
          )}
          {view.name === "invite" && (
            <InviteView
              invitation={view.invitation}
              email={email}
              membership={membership}
              departed={departed}
              accept={state.accept}
              onAccept={accept}
              notNowHref={back.href}
            />
          )}
          {view.name === "success" && (
            <SuccessView
              coupleLabel={view.invitation.coupleLabel}
              role={view.role}
              nextPath={view.nextPath}
            />
          )}
          {view.name === "unavailable" && (
            <UnavailableView
              unavailable={view.unavailable}
              email={email}
              departed={departed}
              checking={state.check === "checking"}
              onCheck={check}
              back={back}
              returnPath={returnPath}
              onToast={toast.show}
            />
          )}
        </div>
      </div>
      <Toast message={toast.message} />
    </main>
  );
}
