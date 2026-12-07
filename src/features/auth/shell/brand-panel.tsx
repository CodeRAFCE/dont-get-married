import Link from "next/link";
import { ConnectedMark } from "@/components/brand/connected-mark";
import { ROUTES } from "@/lib/routes";
import {
  BRAND_STATEMENTS,
  BRAND_TAGLINE,
  HOME_LINK_LABEL,
  type AuthScreen,
} from "../copy";
import styles from "./brand-panel.module.css";

/** Editorial side panel shown beside the form on wide screens. */
export function BrandPanel({ screen }: { screen: AuthScreen }) {
  const { lead, emphasis, note } = BRAND_STATEMENTS[screen];

  return (
    <aside className={styles.brandPanel} aria-label="Make My Marriage">
      <ConnectedMark className={styles.art} strokeWidth={0.35} />
      <Link
        className={styles.crest}
        href={ROUTES.home}
        aria-label={HOME_LINK_LABEL}
      >
        <ConnectedMark className={styles.crestMark} strokeWidth={3} />
        <span className={styles.crestName}>make my marriage</span>
        <span className={styles.crestTag}>{BRAND_TAGLINE}</span>
      </Link>
      <div className={styles.statement}>
        <p className={styles.statementText}>
          {lead} <em>{emphasis}</em>
        </p>
        <p className={styles.note}>{note}</p>
      </div>
    </aside>
  );
}
