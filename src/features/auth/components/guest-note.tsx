import type { ReactNode } from "react";
import { Mail } from "lucide-react";

/** Quiet footnote under a panel, separated by a hairline. */
export function GuestNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-5 flex items-start gap-2.5 border-t border-border/70 pt-3.5 text-sm leading-relaxed text-muted-foreground">
      <Mail
        className="mt-0.5 size-4 shrink-0 text-primary"
        aria-hidden="true"
      />
      <span>{children}</span>
    </p>
  );
}
