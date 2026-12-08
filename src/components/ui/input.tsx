import type * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const inputVariants = cva(
  [
    "block w-full min-w-0 appearance-none rounded-lg border border-input bg-surface font-medium text-foreground",
    "placeholder:font-normal placeholder:text-input",
    "motion-safe:transition-[border-color,box-shadow] hover:border-muted-foreground",
    "focus-visible:border-ring focus-visible:shadow-[0_0_0_1px_var(--ring),0_0_0_5px_rgb(121_68_87/16%)] focus-visible:outline-none",
    "aria-invalid:border-error aria-invalid:shadow-[0_0_0_1px_var(--error)]",
    "aria-invalid:focus-visible:shadow-[0_0_0_1px_var(--error),0_0_0_5px_rgb(156_41_62/14%)]",
    "read-only:bg-background read-only:text-muted-foreground",
    "disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground",
  ],
  {
    variants: {
      size: {
        default: "h-11 px-3 text-base",
        /** Medium form fields, such as the account screens. */
        md: "h-12 px-3.5 text-[0.9375rem]",
        /** Large form fields, such as the account screens. */
        lg: "h-13 px-4 text-base",
        /** Roomy wizard fields, such as wedding setup: 50px, 16px text. */
        roomy: "h-12.5 px-3.5 text-base",
      },
    },
    defaultVariants: { size: "default" },
  },
);

export function Input({
  className,
  size = "default",
  type = "text",
  ...props
}: Omit<React.ComponentProps<"input">, "size"> &
  VariantProps<typeof inputVariants>) {
  return (
    <input
      type={type}
      data-slot="input"
      data-size={size}
      className={cn(inputVariants({ size }), className)}
      {...props}
    />
  );
}
