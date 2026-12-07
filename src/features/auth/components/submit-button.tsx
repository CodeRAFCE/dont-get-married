import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";

type SubmitButtonProps = {
  pending: boolean;
  /** Visible label while the request is in flight, such as "Logging in…". */
  pendingLabel: string;
  children: ReactNode;
  /** Blocks submitting while not busy, such as during a rate-limit wait. */
  disabled?: boolean;
  className?: string;
};

/** Full-width primary submit that stays brand-coloured while busy. */
export function SubmitButton({
  pending,
  pendingLabel,
  children,
  disabled = false,
  className,
}: SubmitButtonProps) {
  return (
    <Button
      type="submit"
      size="lg"
      disabled={pending || disabled}
      className={cn(
        "w-full",
        pending &&
          "disabled:bg-primary disabled:text-primary-foreground disabled:opacity-90",
        className,
      )}
    >
      {pending ? (
        <>
          <Spinner className="size-5" />
          <span>{pendingLabel}</span>
        </>
      ) : (
        children
      )}
    </Button>
  );
}
