import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { VariantProps } from "class-variance-authority";
import { Button, type buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";

const actions = {
  signup: { label: "Start planning", href: ROUTES.register },
  login: { label: "Log in", href: ROUTES.login },
  workspace: { label: "Go to workspace", href: ROUTES.onboarding },
} as const;

type AccountActionProps = {
  intent: keyof typeof actions;
  variant?: VariantProps<typeof buttonVariants>["variant"];
  size?: "default" | "xl";
  withArrow?: boolean;
  className?: string;
};

/** Sign-up, log-in and workspace links, styled as buttons. */
export function AccountAction({
  intent,
  variant = intent === "login" ? "outline" : "default",
  size = "default",
  withArrow = false,
  className,
}: AccountActionProps) {
  const { label, href } = actions[intent];

  return (
    <Button
      asChild
      variant={variant}
      size={size}
      className={cn("rounded-xl", className)}
    >
      <Link href={href}>
        {label}
        {withArrow && <ArrowRight aria-hidden="true" />}
      </Link>
    </Button>
  );
}
