import type * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-semibold motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:bg-disabled disabled:text-disabled-foreground [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active",
        outline:
          "border border-input bg-background text-foreground hover:bg-accent active:bg-neutral",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-accent active:bg-neutral",
        ghost: "text-foreground hover:bg-muted active:bg-neutral",
        /** Bordered, low-emphasis: icon buttons in the workspace. */
        quiet:
          "border border-neutral bg-surface text-foreground-soft hover:border-[color-mix(in_srgb,var(--neutral),var(--foreground)_12%)] hover:bg-hover-surface active:bg-muted",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive-hover active:bg-destructive-active",
        link: "text-primary underline-offset-4 hover:underline active:text-primary-active",
      },
      size: {
        default: "h-11 px-4",
        xs: "h-6 gap-1 px-2 text-xs",
        sm: "h-8 px-3",
        md: "h-10 rounded-lg px-3.5",
        lg: "h-12 px-6",
        cta: "h-12 rounded-[0.75rem] px-[1.375rem] text-[0.9375rem]",
        xl: "h-[3.375rem] rounded-xl px-6 text-base",
        icon: "size-11",
        "icon-xs": "size-6",
        "icon-sm": "size-8.5 rounded-[0.5625rem]",
        "icon-md": "size-10 rounded-lg [&_svg:not([class*='size-'])]:size-4.5",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export function Button({
  asChild = false,
  className,
  variant = "default",
  size = "default",
  disabled,
  type = "button",
  ...props
}: Omit<React.ComponentProps<"button">, "disabled"> &
  VariantProps<typeof buttonVariants> &
  (
    | { asChild?: false; disabled?: boolean }
    | { asChild: boolean; disabled?: never }
  )) {
  if (asChild && disabled) {
    throw new Error("Use a native Button for disabled actions.");
  }
  const Component = asChild ? Slot : "button";

  return (
    <Component
      data-slot="button"
      data-variant={variant}
      data-size={size}
      type={asChild ? undefined : type}
      disabled={disabled}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
