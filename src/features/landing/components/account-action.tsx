import { ArrowRight } from "lucide-react";
import type { VariantProps } from "class-variance-authority";
import { Button, type buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ACCOUNT_PREVIEW_ID } from "../constants";

const labels = {
  signup: "Start planning",
  login: "Log in",
} as const;

type AccountActionProps = {
  intent: keyof typeof labels;
  variant?: VariantProps<typeof buttonVariants>["variant"];
  size?: "default" | "xl";
  withArrow?: boolean;
  className?: string;
};

/**
 * Sign-up and log-in buttons. Until accounts ship, both open the
 * "Accounts are coming" dialog.
 */
export function AccountAction({
  intent,
  variant = intent === "login" ? "outline" : "default",
  size = "default",
  withArrow = false,
  className,
}: AccountActionProps) {
  return (
    <Button
      variant={variant}
      size={size}
      className={cn("rounded-xl", className)}
      popoverTarget={ACCOUNT_PREVIEW_ID}
    >
      {labels[intent]}
      {withArrow && <ArrowRight aria-hidden="true" />}
    </Button>
  );
}
