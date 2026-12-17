import type { ReactNode } from "react";
import styles from "./panel-header.module.css";

type PanelHeaderProps = {
  /** Id for the panel's aria-labelledby. */
  id: string;
  title: string;
  /** Links and buttons on the right. */
  children?: ReactNode;
};

/** A panel's title row with its actions. */
export function PanelHeader({ id, title, children }: PanelHeaderProps) {
  return (
    <div className={styles.header}>
      <h2 className={styles.title} id={id}>
        {title}
      </h2>
      {children && <div className={styles.actions}>{children}</div>}
    </div>
  );
}
