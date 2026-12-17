import { PenLine, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import shared from "../auth.module.css";
import { Spinner } from "@/components/forms/spinner";

type ResendActionsProps = {
  label: string;
  sending: boolean;
  /** True while a cooldown blocks another request. */
  waiting?: boolean;
  onResend: () => void;
  onUseDifferentEmail: () => void;
};

/** "Resend" and "Use a different email" under a sent-email confirmation. */
export function ResendActions({
  label,
  sending,
  waiting = false,
  onResend,
  onUseDifferentEmail,
}: ResendActionsProps) {
  return (
    <div className={shared.actions}>
      <Button
        variant="outline"
        size="lg"
        className="w-full bg-surface"
        disabled={sending || waiting}
        onClick={onResend}
      >
        {sending ? (
          <>
            <Spinner className="size-5" />
            <span>Sending…</span>
          </>
        ) : (
          <>
            <RotateCw aria-hidden="true" />
            <span className="tabular-nums">{label}</span>
          </>
        )}
      </Button>
      <button
        type="button"
        className={shared.linkButton}
        onClick={onUseDifferentEmail}
      >
        <PenLine className="size-4" aria-hidden="true" />
        Use a different email
      </button>
    </div>
  );
}
