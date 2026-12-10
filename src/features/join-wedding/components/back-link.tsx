import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import styles from "./back-link.module.css";

type BackLinkProps = { label: string } & (
  { href: string } | { onClick: () => void }
);

/** "Back to …" above the card: a link out, or a button back to the list. */
export function BackLink(props: BackLinkProps) {
  const content = (
    <>
      <ArrowLeft className={styles.icon} aria-hidden="true" />
      {props.label}
    </>
  );
  return "href" in props ? (
    <Link className={styles.back} href={props.href}>
      {content}
    </Link>
  ) : (
    <button type="button" className={styles.back} onClick={props.onClick}>
      {content}
    </button>
  );
}
