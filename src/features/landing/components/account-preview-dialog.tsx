import { Button } from "@/components/ui/button";
import { ACCOUNT_PREVIEW_ID } from "../constants";
import styles from "./account-preview-dialog.module.css";

const titleId = `${ACCOUNT_PREVIEW_ID}-title`;

/** Native popover opened by every `AccountAction` until accounts ship. */
export function AccountPreviewDialog() {
  return (
    <div
      id={ACCOUNT_PREVIEW_ID}
      popover="auto"
      role="dialog"
      aria-labelledby={titleId}
      className={styles.dialog}
    >
      <h2 id={titleId}>Accounts are coming</h2>
      <p>Registration and log in will open when accounts are available.</p>
      <Button popoverTarget={ACCOUNT_PREVIEW_ID} popoverTargetAction="hide">
        Close
      </Button>
    </div>
  );
}
