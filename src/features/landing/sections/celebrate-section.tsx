import { cn } from "@/lib/utils";
import { sectionIds } from "../journey";
import shared from "../landing.module.css";
import { LivestreamPreview } from "../previews/livestream-preview";
import { MemoriesPreview } from "../previews/memories-preview";
import { QrSharingPreview } from "../previews/qr-sharing-preview";
import styles from "./celebrate-section.module.css";

const titleId = `${sectionIds.celebrate}-title`;

/** Covers both the Celebrate and Remember steps of the journey. */
export function CelebrateSection() {
  return (
    <section
      id={sectionIds.celebrate}
      tabIndex={-1}
      className={cn(shared.section, "bg-section-blush")}
      aria-labelledby={titleId}
    >
      <div className={shared.wrap}>
        <div className={shared.centered}>
          <p className={shared.eyebrow}>Celebrate &amp; Remember</p>
          <h2 id={titleId} className={shared.sectionTitle}>
            Share the day. <em>Keep it</em> for a lifetime.
          </h2>
          <p className={shared.intro}>
            Share a ceremony’s YouTube livestream with invited guests who can’t
            travel, and collect photos in private wedding albums.
          </p>
        </div>

        <div className={styles.grid}>
          <LivestreamPreview />
          <div className={styles.column}>
            <QrSharingPreview />
            <MemoriesPreview id={sectionIds.remember} />
          </div>
        </div>
      </div>
    </section>
  );
}
