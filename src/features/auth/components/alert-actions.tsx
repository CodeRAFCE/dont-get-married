import { Mail, RotateCw } from "lucide-react";
import { ROUTES } from "@/lib/routes";
import type { AlertAction as AlertActionKind } from "../copy";
import { AlertAction } from "@/components/forms/alert-action";

type AlertActionsProps = {
  action?: AlertActionKind;
  onRetry: () => void;
  /** Needed only by forms whose alerts can offer `resend`. */
  onResend?: () => void;
  resending?: boolean;
};

/** Buttons and links a form alert offers, chosen by the alert's `action`. */
export function AlertActions({
  action,
  onRetry,
  onResend,
  resending = false,
}: AlertActionsProps) {
  switch (action) {
    case "retry":
      return (
        <AlertAction icon={RotateCw} onClick={onRetry}>
          Try again
        </AlertAction>
      );
    case "resend":
      return onResend ? (
        <AlertAction icon={Mail} pending={resending} onClick={onResend}>
          {resending ? "Sending…" : "Resend verification email"}
        </AlertAction>
      ) : null;
    case "accountLinks":
      return (
        <>
          <AlertAction href={ROUTES.login}>Log in instead</AlertAction>
          <AlertAction href={ROUTES.forgotPassword}>Reset password</AlertAction>
        </>
      );
    default:
      return null;
  }
}
