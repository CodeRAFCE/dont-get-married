import { Calendar, MapPin } from "lucide-react";
import { formatLongDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Countdown } from "../countdown";
import { countdownSubline, HEADER } from "../copy";
import shared from "../dashboard.module.css";
import type { DashboardView } from "../types";
import { CountdownBlock } from "./countdown-block";
import styles from "./wedding-header.module.css";

type WeddingHeaderProps = {
  wedding: DashboardView["wedding"];
  countdown: Countdown;
  activeEventCount: number;
};

/** Names, date and place, with the countdown on the right. */
export function WeddingHeader(props: WeddingHeaderProps) {
  const { wedding } = props;

  return (
    <section
      className={cn(shared.card, styles.header)}
      aria-labelledby="wedding-names"
    >
      <div className={styles.main}>
        <p className={styles.kicker}>{HEADER.kicker}</p>
        <h2 className={styles.names} id="wedding-names">
          {wedding.partnerOneName} <em>&amp;</em> {wedding.partnerTwoName}
        </h2>
        <div className={styles.details}>
          <span className={styles.detail}>
            <Calendar className={styles.icon} aria-hidden="true" />
            {formatLongDate(wedding.weddingDate)}
          </span>
          {wedding.location && (
            <span className={styles.detail}>
              <MapPin className={styles.icon} aria-hidden="true" />
              {wedding.location}
            </span>
          )}
        </div>
      </div>
      <CountdownBlock
        countdown={props.countdown}
        subline={countdownSubline(props.countdown, props.activeEventCount)}
      />
    </section>
  );
}
