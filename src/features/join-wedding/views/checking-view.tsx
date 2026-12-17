import { ViewHeading } from "../components/view-heading";
import { CHECKING, PAGE } from "../copy";
import styles from "./checking-view.module.css";

const PLACEHOLDERS = ["first", "second"];

/** Skeleton invitations while the first check runs. */
export function CheckingView() {
  return (
    <>
      <ViewHeading
        kicker={PAGE.kicker}
        title={CHECKING.title}
        accent={CHECKING.accent}
      />
      <div className={styles.list} aria-hidden="true">
        {PLACEHOLDERS.map((key) => (
          <div key={key} className={styles.item}>
            <span className={styles.square} />
            <div className={styles.lines}>
              <span className={styles.line} data-width="title" />
              <span className={styles.line} data-width="long" />
              <span className={styles.line} data-width="short" />
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only" role="status">
        {CHECKING.status}
      </span>
    </>
  );
}
