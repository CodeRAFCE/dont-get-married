import type { ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Spinner } from "./spinner";
import styles from "./alert-action.module.css";

type AlertActionProps = { children: ReactNode; icon?: LucideIcon } & (
  { href: string } | { onClick: () => void; pending?: boolean }
);

/** Small outlined button or link inside a form alert. */
export function AlertAction(props: AlertActionProps) {
  const { children, icon: Icon } = props;

  if ("href" in props) {
    return (
      <Link className={styles.action} href={props.href}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={styles.action}
      onClick={props.onClick}
      disabled={props.pending}
    >
      {props.pending ? (
        <Spinner className={styles.icon} />
      ) : (
        Icon && <Icon className={styles.icon} aria-hidden="true" />
      )}
      {children}
    </button>
  );
}
