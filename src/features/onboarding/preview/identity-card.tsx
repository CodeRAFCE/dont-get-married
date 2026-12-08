import { MapPin } from "lucide-react";
import { WeddingCover } from "../components/wedding-cover";
import { countdownText, PREVIEW } from "../copy";
import type { WeddingDetails } from "../types";
import styles from "./identity-card.module.css";
import { weddingSummary } from "./wedding-summary";

type IdentityCardProps = {
  details: WeddingDetails;
  coverUrl?: string;
  today: string;
};

/** Live preview of the wedding as it will head the dashboard. */
export function IdentityCard({ details, coverUrl, today }: IdentityCardProps) {
  const summary = weddingSummary(details, today);
  const countdown = countdownText(summary.days);

  return (
    <div className={styles.card}>
      <WeddingCover imageUrl={coverUrl} />
      <div className={styles.body}>
        <div className={styles.kicker}>{PREVIEW.kicker}</div>
        <div
          className={styles.names}
          data-pending={summary.namesPending ? "" : undefined}
        >
          {summary.partnerOne} <em>&amp;</em> {summary.partnerTwo}
        </div>
        <div className={styles.line}>{summary.line}</div>
        <div
          className={styles.countdown}
          data-pending={summary.days === null ? "" : undefined}
        >
          <b>{countdown.value}</b>
          <span>{countdown.unit}</span>
        </div>
        {summary.location && (
          <div className={styles.meta}>
            <MapPin aria-hidden="true" />
            {summary.location}
          </div>
        )}
      </div>
    </div>
  );
}
