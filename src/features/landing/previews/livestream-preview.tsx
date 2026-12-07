import { LockKeyhole, Play } from "lucide-react";
import styles from "./livestream-preview.module.css";

/** Mock YouTube livestream player for invited guests. */
export function LivestreamPreview() {
  return (
    <div
      className={styles.stream}
      role="img"
      aria-label="Illustrative YouTube livestream player for the wedding ceremony, available to invited guests."
    >
      <div className={styles.top}>
        <span>Livestream preview</span>
        <span>
          <LockKeyhole size={14} aria-hidden="true" /> Invited guests only
        </span>
      </div>
      <div className={styles.art} aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className={styles.play}>
        <Play size={25} aria-hidden="true" />
      </div>
      <div className={styles.caption}>
        <strong>
          Wedding · <em>the pheras</em>
        </strong>
        <p>YouTube livestream · Lakeside lawn, Udaipur</p>
      </div>
    </div>
  );
}
