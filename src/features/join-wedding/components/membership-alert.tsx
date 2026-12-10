import { ConnectedMark } from "@/components/brand/connected-mark";
import { FormAlert } from "@/components/forms/form-alert";
import { INVITE } from "../copy";
import { membershipLine } from "../format";
import type { CurrentMembership } from "../types";
import styles from "./membership-alert.module.css";

/** Warns that the current wedding must be left first, and shows which one. */
export function MembershipAlert({
  membership,
}: {
  membership: CurrentMembership;
}) {
  return (
    <FormAlert
      className={styles.alert}
      iconStyle="circle"
      alert={{ kind: "warning", ...INVITE.member }}
    >
      <div className={styles.current}>
        <span className={styles.mark} aria-hidden="true">
          <ConnectedMark className={styles.markIcon} />
        </span>
        <div className={styles.text}>
          <b className={styles.names}>{membership.coupleLabel}</b>
          <span className={styles.line}>{membershipLine(membership)}</span>
        </div>
      </div>
    </FormAlert>
  );
}
