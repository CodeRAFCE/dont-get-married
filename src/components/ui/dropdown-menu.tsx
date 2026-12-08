"use client";

import type * as React from "react";
import { DropdownMenu as Primitive } from "radix-ui";
import { cn } from "@/lib/utils";

export const DropdownMenu = Primitive.Root;
export const DropdownMenuTrigger = Primitive.Trigger;

/** The floating panel. Opens below the trigger, aligned to its end edge. */
export function DropdownMenuContent({
  className,
  align = "end",
  sideOffset = 8,
  collisionPadding = 12,
  ...props
}: React.ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Content
        data-slot="dropdown-menu-content"
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn(
          "z-50 w-75 max-w-[calc(100vw-1.5rem)] rounded-[0.75rem] border border-neutral/70 bg-popover p-1.5 text-popover-foreground shadow-[0_24px_48px_-24px_rgb(48_45_46/40%)] outline-none motion-safe:animate-pop-in",
          className,
        )}
        {...props}
      />
    </Primitive.Portal>
  );
}

/** A row: icon then label. Use `asChild` to render a link. */
export function DropdownMenuItem({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Item>) {
  return (
    <Primitive.Item
      data-slot="dropdown-menu-item"
      className={cn(
        "flex min-h-10.5 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-left text-sm font-medium text-foreground no-underline outline-none select-none hover:text-foreground data-highlighted:bg-hover-surface data-disabled:pointer-events-none data-disabled:opacity-60 [&_svg]:size-4.25 [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Separator>) {
  return (
    <Primitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("mx-1 my-1.5 h-px bg-hairline-faint", className)}
      {...props}
    />
  );
}
