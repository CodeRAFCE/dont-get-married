import type { Countdown } from "../countdown";
import { daysToGoUnit, HEADER } from "../copy";
import styles from "./countdown-block.module.css";

type CountdownBlockProps = { countdown: Countdown; subline: string };

/** "70 days to go", "Today's the day" or "Happily married", and a subline. */
export function CountdownBlock({ countdown, subline }: CountdownBlockProps) {
  return (
    <div className={styles.countdown}>
      {countdown.kind === "before" ? (
        <p className={styles.row}>
          <span className={styles.number}>{countdown.days}</span>
          <span className={styles.unit}>{daysToGoUnit(countdown.days)}</span>
        </p>
      ) : (
        <p className={styles.words}>
          {countdown.kind === "today" ? HEADER.today : HEADER.after}
        </p>
      )}
      <p className={styles.subline}>{subline}</p>
    </div>
  );
}
