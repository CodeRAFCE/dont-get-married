import styles from "./view-heading.module.css";

type ViewHeadingProps = {
  kicker?: string;
  title: string;
  /** Italic, rose-coloured end of the title. */
  accent?: string;
  lead?: string;
};

/** Kicker, display heading and lead at the top of each screen. */
export function ViewHeading({ kicker, title, accent, lead }: ViewHeadingProps) {
  return (
    <>
      {kicker && <p className={styles.kicker}>{kicker}</p>}
      <h1 className={styles.heading}>
        {title}
        {accent && (
          <>
            {" "}
            <em>{accent}</em>
          </>
        )}
      </h1>
      {lead && <p className={styles.lead}>{lead}</p>}
    </>
  );
}
