import type { ReactNode } from "react";
import {
  CircleAlert,
  CircleCheck,
  Info,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import type { AlertKind, AlertMessage } from "./alert";
import styles from "./form-alert.module.css";

const icons: Record<AlertKind, LucideIcon> = {
  error: CircleAlert,
  warning: TriangleAlert,
  info: Info,
  success: CircleCheck,
};

type FormAlertProps = {
  alert: AlertMessage | null;
  /** Buttons or links that resolve the alert, such as "Try again". */
  children?: ReactNode;
  className?: string;
  /**
   * "kind" picks an icon per alert kind (auth designs); "circle" always shows
   * the circled exclamation (onboarding designs).
   */
  iconStyle?: "kind" | "circle";
};

/**
 * Message about the whole form. The live region stays mounted so screen
 * readers announce each new alert.
 */
export function FormAlert({
  alert,
  children,
  className,
  iconStyle = "kind",
}: FormAlertProps) {
  const Icon = !alert
    ? null
    : iconStyle === "circle"
      ? CircleAlert
      : icons[alert.kind];

  return (
    <div aria-live="polite" className={className}>
      {alert && Icon && (
        <div
          className={styles.alert}
          data-kind={alert.kind}
          role={alert.kind === "error" ? "alert" : "status"}
        >
          <Icon className={styles.icon} aria-hidden="true" />
          <div>
            <p className={styles.title}>{alert.title}</p>
            <p className={styles.body}>{alert.body}</p>
            {alert.reference && (
              <p className={styles.reference}>{alert.reference}</p>
            )}
            {children && <div className={styles.actions}>{children}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
