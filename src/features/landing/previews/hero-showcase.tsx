import { ConnectedMark } from "@/components/brand/connected-mark";
import { DashboardPreview } from "./dashboard-preview";
import { InvitationPreview } from "./invitation-preview";
import styles from "./hero-showcase.module.css";

/** The organizer dashboard beside a guest's invitation, below the hero copy. */
export function HeroShowcase() {
  return (
    <figure className={styles.showcase}>
      <div className={styles.devices}>
        <DashboardPreview className={styles.dashboard} />
        <div className={styles.divider} aria-hidden="true">
          <ConnectedMark className="size-9" />
        </div>
        <InvitationPreview className={styles.phone} />
      </div>
      <figcaption>
        Illustrative product previews · Sample names, dates and amounts
      </figcaption>
    </figure>
  );
}
