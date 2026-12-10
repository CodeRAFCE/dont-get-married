import type { ReactNode } from "react";
import { Spinner } from "@/components/forms/spinner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type BusyButtonProps = {
  pending: boolean;
  /** Visible label while the request is in flight, such as "Joining…". */
  pendingLabel: string;
  onClick: () => void;
  children: ReactNode;
  className?: string;
};

/** Primary action button that stays brand-coloured while its request runs. */
export function BusyButton({
  pending,
  pendingLabel,
  onClick,
  children,
  className,
}: BusyButtonProps) {
  return (
    <Button
      size="cta"
      onClick={onClick}
      disabled={pending}
      className={cn(
        pending &&
          "disabled:bg-primary disabled:text-primary-foreground disabled:opacity-90",
        className,
      )}
    >
      {pending ? (
        <>
          <Spinner />
          <span>{pendingLabel}</span>
        </>
      ) : (
        children
      )}
    </Button>
  );
}
